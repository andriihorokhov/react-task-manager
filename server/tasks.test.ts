import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { Server } from 'node:http';
import jwt from 'jsonwebtoken';
import type { AddressInfo } from 'node:net';
import prisma from './db.ts';
import { passwordResetsSettled, resetEmailsFor } from './passwordReset.ts';
import { LIMIT_REACHED, MODEL_TIMEOUT, runSubtasksJob } from './worker.ts';
const app = await import('./app.ts');

const createUser = async (email: string) => {
  return await prisma.user.create({
    data: {
      email: email,
      name: 'Test User',
      password: 'test123456',
    },
  });
};
const createProject = async (userId: number) => {
  return await prisma.project.create({
    data: {
      name: 'Test Project',
      description: 'Test Description',
      authorId: userId,
    },
  });
};
const createTask = async (userId: number, projectId: number) => {
  return await prisma.task.create({
    data: {
      name: 'Test Task',
      description: 'Test Description',
      published: false,
      authorId: userId,
      projectId: projectId,
    },
  });
};

const deleteProjectAndUser = async (projectId: number, userId: number) => {
  await prisma.project.delete({
    where: {
      id: projectId,
    },
  });
  await prisma.user.delete({
    where: {
      id: userId,
    },
  });
};

const registerUser = async (
  email: string,
  server: Server,
  name: string = 'Test User',
  headers: Record<string, string> = {},
) => {
  const address = server.address() as AddressInfo;
  return await fetch(`http://127.0.0.1:${address.port}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({
      email: email,
      name: name,
      password: 'test123456',
    }),
    credentials: 'include',
  });
};

const loginUser = async (email: string, server: Server) => {
  const address = server.address() as AddressInfo;
  return await fetch(`http://127.0.0.1:${address.port}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email,
      password: 'test123456',
    }),
    credentials: 'include',
  });
};
describe('Tasks API', () => {
  it('should return a 200 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const user = await createUser('test@test.com');
    const project = await createProject(user.id);
    const projectId = project.id;
    const userId = user.id;
    try {
      await registerUser('test@test1.com', server);
      const loginResponse = await loginUser('test@test1.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(`http://127.0.0.1:${address.port}/tasks`, {
        credentials: 'include',
        headers: {
          Cookie: cookie,
        },
      });
      assert.equal(response.status, 200);
    } finally {
      await deleteProjectAndUser(projectId, userId);
      await prisma.user.delete({
        where: {
          email: 'test@test1.com',
        },
      });
      server.close();
    }
  });
  it('should create a task', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;

    await registerUser('test@test10.com', server);
    const user = await prisma.user.findUnique({
      where: {
        email: 'test@test10.com',
      },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const projectId = project.id;
    const userId = user.id;
    try {
      const loginResponse = await loginUser('test@test10.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/projects/${projectId}/tasks`,
        {
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          method: 'POST',
          body: JSON.stringify({
            title: 'Test Task',
          }),
        },
      );
      assert.equal(response.status, 201);
    } finally {
      await deleteProjectAndUser(projectId, userId);
      server.close();
    }
  });
  it('should update a task', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test2.com', server);
    const user = await prisma.user.findUnique({
      where: {
        email: 'test@test2.com',
      },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const task = await createTask(user.id, project.id);
    const taskId = task.id;
    const userId = user.id;
    const projectId = project.id;
    try {
      const loginResponse = await loginUser('test@test2.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${taskId}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title: 'Updated Task' }),
        },
      );
      assert.equal(response.status, 200);
    } finally {
      await deleteProjectAndUser(projectId, userId);
      server.close();
    }
  });
  it('should delete a task', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test3.com', server);
    const user = await prisma.user.findUnique({
      where: {
        email: 'test@test3.com',
      },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const task = await createTask(user.id, project.id);
    const taskId = task.id;
    const userId = user.id;
    const projectId = project.id;
    try {
      const loginResponse = await loginUser('test@test3.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${taskId}`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
        },
      );
      assert.equal(response.status, 200);
    } finally {
      await deleteProjectAndUser(projectId, userId);
      server.close();
    }
  });
  // register user
  it('should register a user', async () => {
    const server = app.default.listen(0);
    try {
      const response = await registerUser('test@test4.com', server);
      assert.equal(response.status, 201);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test4.com',
        },
      });
      server.close();
    }
  });
  it('the eleventh register in an hour from one address is rejected', async () => {
    const server = app.default.listen(0);
    const emails: string[] = [];
    try {
      const statuses: number[] = [];
      let blockedBody: { error?: string } = {};
      for (let call = 0; call < 11; call++) {
        const email = `register-limit-${call}@test.com`;
        emails.push(email);
        const response = await registerUser(email, server, 'Test User', {
          'x-register-bucket': 'limit',
        });
        statuses.push(response.status);
        if (response.status === 429) {
          blockedBody = (await response.json()) as { error?: string };
        }
      }
      assert.deepEqual(
        statuses,
        [201, 201, 201, 201, 201, 201, 201, 201, 201, 201, 429],
      );
      assert.equal(
        blockedBody.error,
        'Too many requests, please try again later.',
      );
      const otherEmail = 'register-limit-other@test.com';
      emails.push(otherEmail);
      const other = await registerUser(otherEmail, server, 'Test User', {
        'x-register-bucket': 'other',
      });
      assert.equal(other.status, 201);
      const login = await loginUser('register-limit-0@test.com', server);
      assert.equal(login.status, 200);
    } finally {
      for (const email of emails) {
        await prisma.user.deleteMany({
          where: {
            email: email,
          },
        });
      }
      server.close();
    }
  });
  // login user
  it('should login a user', async () => {
    const server = app.default.listen(0);
    try {
      await registerUser('test@test5.com', server);
      const response = await loginUser('test@test5.com', server);
      assert.equal(response.status, 200);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test5.com',
        },
      });
      server.close();
    }
  });
  // /tasks without cookie
  it('should return a 401 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test6.com', server);
      await loginUser('test@test6.com', server);

      const response = await fetch(`http://127.0.0.1:${address.port}/tasks`, {
        credentials: 'include',
      });
      assert.equal(response.status, 401);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test6.com',
        },
      });
      server.close();
    }
  });
  // /tasks with cookie
  it('should return a 200 status code and the tasks', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test7.com', server);
      const loginResponse = await loginUser('test@test7.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(`http://127.0.0.1:${address.port}/tasks`, {
        credentials: 'include',
        headers: {
          Cookie: cookie,
        },
      });
      assert.equal(response.status, 200);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test7.com',
        },
      });
      server.close();
    }
  });
  // two accounts
  it('should not allow a user to access a task they did not create', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const user1 = await createUser('test@test8.com');
    const project = await createProject(user1.id);
    const task = await createTask(user1.id, project.id);
    const taskId = task.id;
    await registerUser('test@test9.com', server);
    try {
      const loginResponse = await loginUser('test@test9.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      // GET /tasks
      const getResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks`,
        {
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          method: 'GET',
        },
      );
      const getResponseData = (await getResponse.json()) as {
        tasks: unknown[];
        total: number;
      };
      assert.equal(getResponseData.tasks.length, 0);
      assert.equal(getResponseData.total, 0);

      // PATCH
      await fetch(`http://127.0.0.1:${address.port}/tasks/${taskId}`, {
        credentials: 'include',
        headers: {
          Cookie: cookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Updated Task' }),
        method: 'PATCH',
      });
      const row = await prisma.task.findUnique({
        where: {
          id: taskId,
        },
      });
      assert.equal(row?.name, 'Test Task');
      // DELETE
      await fetch(`http://127.0.0.1:${address.port}/tasks/${taskId}`, {
        credentials: 'include',
        headers: {
          Cookie: cookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Updated Task' }),
        method: 'DELETE',
      });
      const row2 = await prisma.task.findUnique({
        where: {
          id: taskId,
        },
      });

      assert.notEqual(row2, null);
      assert.equal(getResponse.status, 200);
    } finally {
      await deleteProjectAndUser(project.id, user1.id);
      await prisma.user.delete({
        where: {
          email: 'test@test9.com',
        },
      });
      server.close();
    }
  });
  // invalid body
  it('should return a 400 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test11.com', server);
      const loginResponse = await loginUser('test@test11.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/projects/1/tasks`,
        {
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title: 123 }),
          method: 'POST',
        },
      );
      assert.equal(response.status, 400);
      const responseData = (await response.json()) as { message: string };
      assert.equal(responseData.message, 'Invalid request body');
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test11.com',
        },
      });
      server.close();
    }
  });
  // email already exists
  it('should return a 409 status code', async () => {
    const server = app.default.listen(0);
    await registerUser('test@test12.com', server);
    try {
      const response = await registerUser('test@test12.com', server);
      assert.equal(response.status, 409);
      const responseData = (await response.json()) as { message: string };
      assert.equal(responseData.message, 'Email already exists');
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test12.com',
        },
      });
      server.close();
    }
  });
  // 500 error
  it('should return a 500 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test13.com', server);
    const loginResponse = await loginUser('test@test13.com', server);
    const cookie = loginResponse.headers
      .get('Set-Cookie')
      ?.split(';')[0] as string;
    try {
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/not-a-number`,
        {
          credentials: 'include',
          method: 'PATCH',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title: 'Updated Task' }),
        },
      );

      assert.equal(response.status, 500);
      const responseData = (await response.json()) as {
        error: string;
        message: string;
      };
      assert.equal(responseData.error, 'Internal server error');
      assert.equal(responseData.message, 'Internal server error');
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test13.com',
        },
      });
      server.close();
    }
  });
  // Email not found
  it('should return a 401 status code', async () => {
    const server = app.default.listen(0);
    try {
      const response = await loginUser('test@test14.com', server);
      assert.equal(response.status, 401);
      const responseData = (await response.json()) as { message: string };
      assert.equal(responseData.message, 'Invalid credentials');
    } finally {
      server.close();
    }
  });
  // Invalid password
  it('should return a 401 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test15.com', server);
      const response = await fetch(`http://127.0.0.1:${address.port}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@test15.com',
          password: 'invalid123456789',
        }),
      });
      assert.equal(response.status, 401);
      const responseData = (await response.json()) as { message: string };
      assert.equal(responseData.message, 'Invalid credentials');
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test15.com',
        },
      });
      server.close();
    }
  });
  // other cookie before token
  it('should return a 401 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test16.com', server);

    try {
      const loginResponse = await loginUser('test@test16.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      // get /tasks
      const getResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks`,
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            Cookie: 'foo=bar; ' + cookie,
          },
        },
      );
      assert.equal(getResponse.status, 200);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test16.com',
        },
      });
      server.close();
    }
  });
  // /projects without cookie
  it('should return a 401 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test17.com', server);
      await loginUser('test@test17.com', server);

      const response = await fetch(
        `http://127.0.0.1:${address.port}/projects`,
        {
          credentials: 'include',
        },
      );
      assert.equal(response.status, 401);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test17.com',
        },
      });
      server.close();
    }
  });
  // two accounts
  it('should not allow a user to access a project they did not create', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test18.com', server);
      const user1 = await prisma.user.findUnique({
        where: {
          email: 'test@test18.com',
        },
      });
      if (!user1) {
        throw new Error('User not found');
      }
      const project1 = await createProject(user1.id);
      await registerUser('test@test19.com', server);
      const loginResponse1 = await loginUser('test@test18.com', server);
      const cookie1 = loginResponse1.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const loginResponse2 = await loginUser('test@test19.com', server);
      const cookie2 = loginResponse2.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      // GET /projects user1
      const getResponse = await fetch(
        `http://127.0.0.1:${address.port}/projects`,
        {
          credentials: 'include',
          headers: {
            Cookie: cookie1,
            'Content-Type': 'application/json',
          },
          method: 'GET',
        },
      );
      // GET /projects user2
      const getResponse2 = await fetch(
        `http://127.0.0.1:${address.port}/projects`,
        {
          credentials: 'include',
          headers: {
            Cookie: cookie2,
            'Content-Type': 'application/json',
          },
          method: 'GET',
        },
      );
      const getResponseData1 = (await getResponse.json()) as { id: number }[];
      const getResponseData2 = (await getResponse2.json()) as { id: number }[];
      // chech users project1 is not in user2's projects
      assert.equal(
        getResponseData1.some((project) => project.id === project1.id),
        true,
      );
      assert.equal(
        getResponseData2.some((project) => project.id === project1.id),
        false,
      );
    } finally {
      const emails = ['test@test18.com', 'test@test19.com'];
      await prisma.task.deleteMany({
        where: {
          author: { email: { in: emails } },
        },
      });
      await prisma.project.deleteMany({
        where: {
          author: { email: { in: emails } },
        },
      });
      await prisma.user.deleteMany({
        where: {
          email: { in: emails },
        },
      });

      server.close();
    }
  });
  // /me
  it('should return a 200 status code and the user', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      await registerUser('test@test20.com', server, 'Alex');
      const user = await prisma.user.findUnique({
        where: {
          email: 'test@test20.com',
        },
      });
      if (!user) {
        throw new Error('User not found');
      }
      const loginResponse = await loginUser('test@test20.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(`http://127.0.0.1:${address.port}/me`, {
        credentials: 'include',
        headers: {
          Cookie: cookie,
        },
      });
      //У відповіді name дорівнює переданому імені, поруч є id і email.
      const responseData = (await response.json()) as {
        name: string;
        id: number;
        email: string;
      };
      assert.equal(responseData.name, 'Alex');
      assert.equal(responseData.id, user.id);
      assert.equal(responseData.email, 'test@test20.com');
      assert.equal(response.status, 200);
    } finally {
      await prisma.user.delete({
        where: {
          email: 'test@test20.com',
        },
      });
      server.close();
    }
  });
  // name from 1 to 50 characters
  it('should return a 400 status code', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      const response = await fetch(
        `http://127.0.0.1:${address.port}/register`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: '   ',
            email: 'test@test21.com',
            password: 'test123456',
          }),
        },
      );
      const user = await prisma.user.findUnique({
        where: {
          email: 'test@test21.com',
        },
      });
      assert.equal(user, null);
      assert.equal(response.status, 400);
    } finally {
      await prisma.user.deleteMany({
        where: {
          email: {
            in: ['test@test21.com'],
          },
        },
      });
      server.close();
    }
  });
  it('should return the deadline as the date that was sent', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test22.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'test@test22.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const task = await createTask(user.id, project.id);
    try {
      const loginResponse = await loginUser('test@test22.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ deadline: '2026-04-15' }),
        },
      );
      const responseData = (await response.json()) as { deadline: string };
      assert.equal(response.status, 200);
      assert.equal(responseData.deadline, '2026-04-15');
    } finally {
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  it('should filter tasks by projectId', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test23-filter.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'test@test23-filter.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const projectA = await createProject(user.id);
    const projectB = await createProject(user.id);
    const taskInA = await createTask(user.id, projectA.id);
    await createTask(user.id, projectB.id);
    try {
      const loginResponse = await loginUser('test@test23-filter.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks?projectId=${projectA.id}`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const body = (await response.json()) as { tasks: { id: string }[] };
      assert.equal(response.status, 200);
      assert.equal(body.tasks.length, 1);
      assert.equal(body.tasks[0]?.id, taskInA.id.toString());
    } finally {
      await prisma.project.deleteMany({ where: { authorId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
      server.close();
    }
  });
  it('should save the description sent at create and on update', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test23-desc.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'test@test23-desc.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    try {
      const loginResponse = await loginUser('test@test23-desc.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const createResponse = await fetch(
        `http://127.0.0.1:${address.port}/projects/${project.id}/tasks`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: 'With description',
            description: 'Notes at create',
          }),
        },
      );
      assert.equal(createResponse.status, 201);
      const created = (await createResponse.json()) as { id: string };
      const getResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${created.id}`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const taskBody = (await getResponse.json()) as { description: string };
      assert.equal(taskBody.description, 'Notes at create');
      const patchResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${created.id}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ description: 'Updated notes' }),
        },
      );
      assert.equal(patchResponse.status, 200);
      const getAgain = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${created.id}`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const updatedBody = (await getAgain.json()) as { description: string };
      assert.equal(updatedBody.description, 'Updated notes');
    } finally {
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  it('treats a task due today as not overdue on the overview', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('overview-today@test.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'overview-today@test.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const task = await createTask(user.id, project.id);
    await prisma.task.update({
      where: { id: task.id },
      data: { deadline: new Date('2026-06-15') },
    });
    try {
      const loginResponse = await loginUser('overview-today@test.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/overview?today=2026-06-15`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const body = (await response.json()) as {
        overdue: { id: string }[];
      };
      assert.equal(response.status, 200);
      assert.equal(body.overdue.length, 0);
    } finally {
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  it('includes yesterday on the overview overdue list', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('overview-overdue@test.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'overview-overdue@test.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const task = await createTask(user.id, project.id);
    await prisma.task.update({
      where: { id: task.id },
      data: { deadline: new Date('2026-06-14') },
    });
    try {
      const loginResponse = await loginUser(
        'overview-overdue@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/overview?today=2026-06-15`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const body = (await response.json()) as {
        overdue: { id: string }[];
      };
      assert.equal(response.status, 200);
      assert.equal(body.overdue.length, 1);
      assert.equal(body.overdue[0]?.id, task.id.toString());
    } finally {
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  it('counts completed tasks only in project progress on the overview', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('overview-progress@test.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'overview-progress@test.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const overdueTask = await createTask(user.id, project.id);
    const completedTask = await createTask(user.id, project.id);
    await prisma.task.update({
      where: { id: overdueTask.id },
      data: { deadline: new Date('2026-06-14') },
    });
    await prisma.task.update({
      where: { id: completedTask.id },
      data: { published: true, deadline: new Date('2026-06-14') },
    });
    try {
      const loginResponse = await loginUser(
        'overview-progress@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/overview?today=2026-06-15`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const body = (await response.json()) as {
        overdue: unknown[];
        projects: {
          completedTasks: number;
          totalTasks: number;
          overdueCount: number;
        }[];
      };
      assert.equal(response.status, 200);
      assert.equal(body.overdue.length, 1);
      assert.equal(body.projects[0]?.completedTasks, 1);
      assert.equal(body.projects[0]?.totalTasks, 2);
      assert.equal(body.projects[0]?.overdueCount, 1);
    } finally {
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  it('returns the same task counts on the projects list, zeros for an empty project', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('projects-counts@test.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'projects-counts@test.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const emptyProject = await createProject(user.id);
    const overdueTask = await createTask(user.id, project.id);
    const completedTask = await createTask(user.id, project.id);
    await createTask(user.id, project.id);
    await prisma.task.update({
      where: { id: overdueTask.id },
      data: { deadline: new Date('2026-06-14') },
    });
    await prisma.task.update({
      where: { id: completedTask.id },
      data: { published: true, deadline: new Date('2026-06-14') },
    });
    try {
      const loginResponse = await loginUser('projects-counts@test.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/projects?today=2026-06-15`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const body = (await response.json()) as {
        id: number;
        totalTasks: number;
        completedTasks: number;
        overdueCount: number;
      }[];
      const withTasks = body.find((item) => item.id === project.id);
      const empty = body.find((item) => item.id === emptyProject.id);
      assert.equal(response.status, 200);
      assert.equal(withTasks?.totalTasks, 3);
      assert.equal(withTasks?.completedTasks, 1);
      assert.equal(withTasks?.overdueCount, 1);
      assert.equal(empty?.totalTasks, 0);
      assert.equal(empty?.completedTasks, 0);
      assert.equal(empty?.overdueCount, 0);
    } finally {
      await prisma.project.delete({ where: { id: emptyProject.id } });
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  it('shows no other account tasks on the overview', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const owner = await createUser('overview-owner@test.com');
    const project = await createProject(owner.id);
    const task = await createTask(owner.id, project.id);
    await prisma.task.update({
      where: { id: task.id },
      data: { deadline: new Date('2026-06-14') },
    });
    await registerUser('overview-stranger@test.com', server);
    try {
      const loginResponse = await loginUser(
        'overview-stranger@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/overview?today=2026-06-15`,
        {
          credentials: 'include',
          headers: { Cookie: cookie },
        },
      );
      const body = (await response.json()) as {
        overdue: unknown[];
        projects: unknown[];
      };
      assert.equal(response.status, 200);
      assert.equal(body.overdue.length, 0);
      assert.equal(body.projects.length, 0);
    } finally {
      await deleteProjectAndUser(project.id, owner.id);
      await prisma.user.delete({
        where: { email: 'overview-stranger@test.com' },
      });
      server.close();
    }
  });
  it('should clear the deadline when null is sent', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    await registerUser('test@test23.com', server);
    const user = await prisma.user.findUnique({
      where: { email: 'test@test23.com' },
    });
    if (!user) {
      throw new Error('User not found');
    }
    const project = await createProject(user.id);
    const task = await createTask(user.id, project.id);
    await prisma.task.update({
      where: { id: task.id },
      data: { deadline: new Date('2026-04-15') },
    });
    try {
      const loginResponse = await loginUser('test@test23.com', server);
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ deadline: null }),
        },
      );
      const responseData = (await response.json()) as { deadline: null };
      assert.equal(response.status, 200);
      assert.equal(responseData.deadline, null);
    } finally {
      await deleteProjectAndUser(project.id, user.id);
      server.close();
    }
  });
  // demo copy belongs only to the new user
  it('a demo copy belongs only to the new user', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const userIds: number[] = [];
    const visit = async () => {
      const response = await fetch(`http://127.0.0.1:${address.port}/demo`, {
        method: 'POST',
      });
      assert.equal(response.status, 200);
      const cookie = response.headers.get('Set-Cookie')?.split(';')[0];
      const meResponse = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: {
          Cookie: cookie ?? '',
        },
      });
      const me = (await meResponse.json()) as { id: number };
      userIds.push(me.id);
      const tasksResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks?status=all`,
        {
          headers: {
            Cookie: cookie ?? '',
          },
        },
      );
      const body = (await tasksResponse.json()) as {
        tasks: { id: string }[];
      };
      return body.tasks.map((task) => task.id);
    };
    try {
      const first = await visit();
      const second = await visit();
      assert.ok(first.length > 0);
      assert.ok(second.length > 0);
      assert.equal(
        first.some((id) => second.includes(id)),
        false,
      );
      assert.equal(
        second.some((id) => first.includes(id)),
        false,
      );
    } finally {
      for (const id of userIds) {
        await prisma.project.deleteMany({
          where: {
            authorId: id,
          },
        });
        await prisma.user.delete({
          where: {
            id: id,
          },
        });
      }
      server.close();
    }
  });
  // an expired demo copy is deleted on the next call
  it('an expired demo copy is gone after the next call', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const userIds: number[] = [];
    const openDemo = async () => {
      const response = await fetch(`http://127.0.0.1:${address.port}/demo`, {
        method: 'POST',
      });
      assert.equal(response.status, 200);
      const cookie = response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
      const meResponse = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: {
          Cookie: cookie,
        },
      });
      const me = (await meResponse.json()) as { id: number };
      userIds.push(me.id);
      return me.id;
    };
    try {
      const expiredId = await openDemo();
      const expiredAt = new Date(Date.now() - 25 * 60 * 60 * 1000);
      await prisma.project.updateMany({
        where: {
          authorId: expiredId,
        },
        data: {
          createdAt: expiredAt,
        },
      });
      await prisma.task.updateMany({
        where: {
          authorId: expiredId,
        },
        data: {
          createdAt: expiredAt,
        },
      });
      const freshId = await openDemo();
      const expiredUser = await prisma.user.findUnique({
        where: {
          id: expiredId,
        },
      });
      const expiredProjects = await prisma.project.count({
        where: {
          authorId: expiredId,
        },
      });
      const expiredTasks = await prisma.task.count({
        where: {
          authorId: expiredId,
        },
      });
      const freshTasks = await prisma.task.count({
        where: {
          authorId: freshId,
        },
      });
      assert.equal(expiredUser, null);
      assert.equal(expiredProjects, 0);
      assert.equal(expiredTasks, 0);
      assert.ok(freshTasks > 0);
    } finally {
      for (const id of userIds) {
        await prisma.task.deleteMany({
          where: {
            authorId: id,
          },
        });
        await prisma.project.deleteMany({
          where: {
            authorId: id,
          },
        });
        await prisma.user.deleteMany({
          where: {
            id: id,
          },
        });
      }
      server.close();
    }
  });
  it('the sixth demo call in a minute is rejected', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const userIds: number[] = [];
    try {
      const statuses: number[] = [];
      for (let call = 0; call < 6; call++) {
        const response = await fetch(`http://127.0.0.1:${address.port}/demo`, {
          method: 'POST',
          headers: {
            'x-demo-bucket': 'limit',
          },
        });
        statuses.push(response.status);
        if (response.status !== 200) {
          continue;
        }
        const cookie = response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
        const meResponse = await fetch(`http://127.0.0.1:${address.port}/me`, {
          headers: {
            Cookie: cookie,
          },
        });
        const me = (await meResponse.json()) as { id: number };
        userIds.push(me.id);
      }
      assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
    } finally {
      for (const id of userIds) {
        await prisma.task.deleteMany({
          where: {
            authorId: id,
          },
        });
        await prisma.project.deleteMany({
          where: {
            authorId: id,
          },
        });
        await prisma.user.deleteMany({
          where: {
            id: id,
          },
        });
      }
      server.close();
    }
  });
  it('a task is returned with its subtasks', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    let ownerId: number | undefined;
    let otherId: number | undefined;
    let projectId: number | undefined;
    try {
      await registerUser('test-subtask-owner@test.com', server);
      await registerUser('test-subtask-other@test.com', server);
      const owner = await prisma.user.findUnique({
        where: { email: 'test-subtask-owner@test.com' },
      });
      const other = await prisma.user.findUnique({
        where: { email: 'test-subtask-other@test.com' },
      });
      if (!owner || !other) {
        throw new Error('User not found');
      }
      ownerId = owner.id;
      otherId = other.id;
      const project = await createProject(owner.id);
      projectId = project.id;
      const task = await createTask(owner.id, project.id);
      await prisma.subtask.create({
        data: { name: 'Draft the outline', completed: false, taskId: task.id },
      });
      await prisma.subtask.create({
        data: { name: 'Write the draft', completed: true, taskId: task.id },
      });
      const loginResponse = await loginUser(
        'test-subtask-owner@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}`,
        {
          headers: { Cookie: cookie },
        },
      );
      assert.equal(response.status, 200);
      const body = (await response.json()) as {
        id: string;
        name: string;
        completed: boolean;
        projectId: string;
        projectName: string;
        subtasks: { id: string; name: string; completed: boolean }[];
      };
      assert.equal(body.id, task.id.toString());
      assert.equal(body.name, 'Test Task');
      assert.equal(body.completed, false);
      assert.equal(body.projectId, project.id.toString());
      assert.equal(body.projectName, project.name);
      assert.deepEqual(
        body.subtasks.map((subtask) => ({
          name: subtask.name,
          completed: subtask.completed,
        })),
        [
          { name: 'Draft the outline', completed: false },
          { name: 'Write the draft', completed: true },
        ],
      );
      const listResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks?status=all`,
        { headers: { Cookie: cookie } },
      );
      const list = (await listResponse.json()) as {
        tasks: { subtasks?: unknown }[];
      };
      assert.equal(
        list.tasks.some((item) => item.subtasks !== undefined),
        false,
      );
      const otherLogin = await loginUser('test-subtask-other@test.com', server);
      const otherCookie = otherLogin.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const foreign = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}`,
        { headers: { Cookie: otherCookie } },
      );
      assert.equal(foreign.status, 404);
    } finally {
      if (projectId !== undefined && ownerId !== undefined) {
        await deleteProjectAndUser(projectId, ownerId);
      }
      if (otherId !== undefined) {
        await prisma.user.delete({ where: { id: otherId } });
      }
      server.close();
    }
  });
  it('a subtask tick is saved for its owner', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    let ownerId: number | undefined;
    let otherId: number | undefined;
    let projectId: number | undefined;
    try {
      await registerUser('test-subtask-tick-owner@test.com', server);
      await registerUser('test-subtask-tick-other@test.com', server);
      const owner = await prisma.user.findUnique({
        where: { email: 'test-subtask-tick-owner@test.com' },
      });
      const other = await prisma.user.findUnique({
        where: { email: 'test-subtask-tick-other@test.com' },
      });
      if (!owner || !other) {
        throw new Error('User not found');
      }
      ownerId = owner.id;
      otherId = other.id;
      const project = await createProject(owner.id);
      projectId = project.id;
      const task = await createTask(owner.id, project.id);
      const subtask = await prisma.subtask.create({
        data: { name: 'Draft the outline', completed: false, taskId: task.id },
      });
      const loginResponse = await loginUser(
        'test-subtask-tick-owner@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks/${subtask.id}`,
        {
          method: 'PATCH',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ completed: true }),
        },
      );
      const body = (await response.json()) as {
        id: string;
        name: string;
        completed: boolean;
      };
      const row = await prisma.subtask.findUnique({
        where: { id: subtask.id },
      });
      assert.equal(response.status, 200);
      assert.equal(body.id, subtask.id.toString());
      assert.equal(body.name, 'Draft the outline');
      assert.equal(body.completed, true);
      assert.equal(row?.completed, true);
      const otherLogin = await loginUser(
        'test-subtask-tick-other@test.com',
        server,
      );
      const otherCookie = otherLogin.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const foreign = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks/${subtask.id}`,
        {
          method: 'PATCH',
          headers: {
            Cookie: otherCookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ completed: false }),
        },
      );
      const still = await prisma.subtask.findUnique({
        where: { id: subtask.id },
      });
      assert.equal(foreign.status, 404);
      assert.equal(still?.completed, true);
    } finally {
      if (projectId !== undefined && ownerId !== undefined) {
        await deleteProjectAndUser(projectId, ownerId);
      }
      if (otherId !== undefined) {
        await prisma.user.delete({ where: { id: otherId } });
      }
      server.close();
    }
  });
  it('breaking into subtasks returns 202 and leaves subtasks empty until the worker runs', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    let ownerId: number | undefined;
    let otherId: number | undefined;
    let projectId: number | undefined;
    try {
      await registerUser('test-subtasks-job-owner@test.com', server);
      await registerUser('test-subtasks-job-other@test.com', server);
      const owner = await prisma.user.findUnique({
        where: { email: 'test-subtasks-job-owner@test.com' },
      });
      const other = await prisma.user.findUnique({
        where: { email: 'test-subtasks-job-other@test.com' },
      });
      if (!owner || !other) {
        throw new Error('User not found');
      }
      ownerId = owner.id;
      otherId = other.id;
      const project = await createProject(owner.id);
      projectId = project.id;
      const task = await createTask(owner.id, project.id);
      const loginResponse = await loginUser(
        'test-subtasks-job-owner@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks`,
        {
          method: 'POST',
          headers: { Cookie: cookie },
        },
      );
      assert.equal(response.status, 202);
      const body = (await response.json()) as { jobId: string };
      const job = await prisma.job.findUnique({
        where: { id: parseInt(body.jobId, 10) },
      });
      assert.ok(job);
      assert.equal(body.jobId, job!.id.toString());
      assert.equal(job!.status, 'pending');
      assert.equal(job!.taskId, task.id);
      assert.equal(job!.error, null);
      const subtaskCount = await prisma.subtask.count({
        where: { taskId: task.id },
      });
      assert.equal(subtaskCount, 0);
      const otherLogin = await loginUser(
        'test-subtasks-job-other@test.com',
        server,
      );
      const otherCookie = otherLogin.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const foreign = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks`,
        {
          method: 'POST',
          headers: { Cookie: otherCookie },
        },
      );
      assert.equal(foreign.status, 404);
      const statusResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/jobs/${body.jobId}`,
        { headers: { Cookie: cookie } },
      );
      assert.equal(statusResponse.status, 200);
      const statusBody = (await statusResponse.json()) as {
        id: string;
        status: string;
        error: string | null;
      };
      assert.equal(statusBody.id, body.jobId);
      assert.equal(statusBody.status, 'pending');
      assert.equal(statusBody.error, null);
      const foreignJob = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/jobs/${body.jobId}`,
        { headers: { Cookie: otherCookie } },
      );
      assert.equal(foreignJob.status, 404);
    } finally {
      if (projectId !== undefined && ownerId !== undefined) {
        await deleteProjectAndUser(projectId, ownerId);
      }
      if (otherId !== undefined) {
        await prisma.user.delete({ where: { id: otherId } });
      }
      server.close();
    }
  });
  it('a second breakdown is refused and a hand-written subtask can be removed', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    let ownerId: number | undefined;
    let otherId: number | undefined;
    let projectId: number | undefined;
    try {
      await registerUser('test-manual-subtask-owner@test.com', server);
      await registerUser('test-manual-subtask-other@test.com', server);
      const owner = await prisma.user.findUnique({
        where: { email: 'test-manual-subtask-owner@test.com' },
      });
      const other = await prisma.user.findUnique({
        where: { email: 'test-manual-subtask-other@test.com' },
      });
      if (!owner || !other) {
        throw new Error('User not found');
      }
      ownerId = owner.id;
      otherId = other.id;
      const project = await createProject(owner.id);
      projectId = project.id;
      const task = await createTask(owner.id, project.id);
      const loginResponse = await loginUser(
        'test-manual-subtask-owner@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const created = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks/manual`,
        {
          method: 'POST',
          headers: {
            Cookie: cookie,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: 'Call the client' }),
        },
      );
      assert.equal(created.status, 201);
      const createdBody = (await created.json()) as {
        id: string;
        name: string;
      };
      assert.equal(createdBody.name, 'Call the client');
      const second = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks`,
        {
          method: 'POST',
          headers: { Cookie: cookie },
        },
      );
      assert.equal(second.status, 409);
      const secondBody = (await second.json()) as { error: string };
      assert.equal(secondBody.error, 'This task already has subtasks');
      assert.equal(
        await prisma.subtask.count({ where: { taskId: task.id } }),
        1,
      );
      const otherLogin = await loginUser(
        'test-manual-subtask-other@test.com',
        server,
      );
      const otherCookie = otherLogin.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const foreignDelete = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks/${createdBody.id}`,
        {
          method: 'DELETE',
          headers: { Cookie: otherCookie },
        },
      );
      assert.equal(foreignDelete.status, 404);
      const removed = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${task.id}/subtasks/${createdBody.id}`,
        {
          method: 'DELETE',
          headers: { Cookie: cookie },
        },
      );
      assert.equal(removed.status, 200);
      assert.equal(
        await prisma.subtask.count({ where: { taskId: task.id } }),
        0,
      );
    } finally {
      if (projectId !== undefined && ownerId !== undefined) {
        await deleteProjectAndUser(projectId, ownerId);
      }
      if (otherId !== undefined) {
        await prisma.user.delete({ where: { id: otherId } });
      }
      server.close();
    }
  });
  it('the sixth job in a minute is rejected for that user', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    let ownerId: number | undefined;
    let otherId: number | undefined;
    let projectId: number | undefined;
    let otherProjectId: number | undefined;
    try {
      await registerUser('test-job-limit-owner@test.com', server);
      await registerUser('test-job-limit-other@test.com', server);
      const owner = await prisma.user.findUnique({
        where: { email: 'test-job-limit-owner@test.com' },
      });
      const other = await prisma.user.findUnique({
        where: { email: 'test-job-limit-other@test.com' },
      });
      if (!owner || !other) {
        throw new Error('User not found');
      }
      ownerId = owner.id;
      otherId = other.id;
      const project = await createProject(owner.id);
      projectId = project.id;
      const otherProject = await createProject(other.id);
      otherProjectId = otherProject.id;
      const taskIds: number[] = [];
      for (let index = 0; index < 6; index++) {
        const task = await createTask(owner.id, project.id);
        taskIds.push(task.id);
      }
      const otherTask = await createTask(other.id, otherProject.id);
      const loginResponse = await loginUser(
        'test-job-limit-owner@test.com',
        server,
      );
      const cookie = loginResponse.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const statuses: number[] = [];
      for (const taskId of taskIds) {
        const response = await fetch(
          `http://127.0.0.1:${address.port}/tasks/${taskId}/subtasks`,
          {
            method: 'POST',
            headers: { Cookie: cookie },
          },
        );
        statuses.push(response.status);
      }
      const jobCount = await prisma.job.count({
        where: { task: { authorId: owner.id } },
      });
      assert.deepEqual(statuses, [202, 202, 202, 202, 202, 429]);
      assert.equal(jobCount, 5);
      const otherLogin = await loginUser(
        'test-job-limit-other@test.com',
        server,
      );
      const otherCookie = otherLogin.headers
        .get('Set-Cookie')
        ?.split(';')[0] as string;
      const otherResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks/${otherTask.id}/subtasks`,
        {
          method: 'POST',
          headers: { Cookie: otherCookie },
        },
      );
      assert.equal(otherResponse.status, 202);
    } finally {
      if (projectId !== undefined && ownerId !== undefined) {
        await deleteProjectAndUser(projectId, ownerId);
      }
      if (otherProjectId !== undefined && otherId !== undefined) {
        await deleteProjectAndUser(otherProjectId, otherId);
      }
      server.close();
    }
  });
  it('the worker writes subtasks when the model answers', async () => {
    const owner = await createUser('test-worker-ok@test.com');
    const project = await createProject(owner.id);
    try {
      const task = await createTask(owner.id, project.id);
      const job = await prisma.job.create({ data: { taskId: task.id } });
      await runSubtasksJob(job.id, async () => [
        { name: 'Outline' },
        { name: 'Draft' },
      ]);
      const done = await prisma.job.findUnique({ where: { id: job.id } });
      const subtasks = await prisma.subtask.findMany({
        where: { taskId: task.id },
        orderBy: { id: 'asc' },
      });
      assert.equal(done?.status, 'completed');
      assert.equal(done?.error, null);
      assert.deepEqual(
        subtasks.map((subtask) => subtask.name),
        ['Outline', 'Draft'],
      );
    } finally {
      await deleteProjectAndUser(project.id, owner.id);
    }
  });
  it('a 429 fails the job without a retry and leaves no subtasks', async () => {
    const owner = await createUser('test-worker-429@test.com');
    const project = await createProject(owner.id);
    try {
      const task = await createTask(owner.id, project.id);
      const job = await prisma.job.create({ data: { taskId: task.id } });
      let calls = 0;
      const limitError = Object.assign(new Error('RESOURCE_EXHAUSTED'), {
        status: 429,
      });
      await runSubtasksJob(job.id, async () => {
        calls += 1;
        throw limitError;
      });
      const done = await prisma.job.findUnique({ where: { id: job.id } });
      const subtaskCount = await prisma.subtask.count({
        where: { taskId: task.id },
      });
      assert.equal(calls, 1);
      assert.equal(done?.status, 'failed');
      assert.equal(done?.error, LIMIT_REACHED);
      assert.equal(subtaskCount, 0);
    } finally {
      await deleteProjectAndUser(project.id, owner.id);
    }
  });
  it('a timeout retries once then fails with no subtasks', async () => {
    const owner = await createUser('test-worker-timeout@test.com');
    const project = await createProject(owner.id);
    try {
      const task = await createTask(owner.id, project.id);
      const job = await prisma.job.create({ data: { taskId: task.id } });
      let calls = 0;
      const timeout = new Error('The operation was aborted due to timeout');
      timeout.name = 'TimeoutError';
      await runSubtasksJob(job.id, async () => {
        calls += 1;
        throw timeout;
      });
      const done = await prisma.job.findUnique({ where: { id: job.id } });
      const subtaskCount = await prisma.subtask.count({
        where: { taskId: task.id },
      });
      assert.equal(calls, 2);
      assert.equal(done?.status, 'failed');
      assert.equal(done?.error, MODEL_TIMEOUT);
      assert.equal(subtaskCount, 0);
    } finally {
      await deleteProjectAndUser(project.id, owner.id);
    }
  });
  it('a timeout then a model answer completes the job', async () => {
    const owner = await createUser('test-worker-retry-ok@test.com');
    const project = await createProject(owner.id);
    try {
      const task = await createTask(owner.id, project.id);
      const job = await prisma.job.create({ data: { taskId: task.id } });
      let calls = 0;
      const timeout = new Error('The operation was aborted due to timeout');
      timeout.name = 'TimeoutError';
      await runSubtasksJob(job.id, async () => {
        calls += 1;
        if (calls === 1) {
          throw timeout;
        }
        return [{ name: 'Retry step' }];
      });
      const done = await prisma.job.findUnique({ where: { id: job.id } });
      const subtasks = await prisma.subtask.findMany({
        where: { taskId: task.id },
      });
      assert.equal(calls, 2);
      assert.equal(done?.status, 'completed');
      assert.equal(subtasks[0]?.name, 'Retry step');
    } finally {
      await deleteProjectAndUser(project.id, owner.id);
    }
  });

  it('two tasks on the same deadline are not repeated or skipped', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-cursor-deadline@test.com';
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) throw new Error('User not found');
      const project = await createProject(user.id);
      const earlier = await createTask(user.id, project.id);
      const later = await createTask(user.id, project.id);
      const deadline = new Date('2026-06-01');
      await prisma.task.update({
        where: { id: earlier.id },
        data: { deadline },
      });
      await prisma.task.update({
        where: { id: later.id },
        data: { deadline },
      });
      const loginResponse = await loginUser(email, server);
      const cookie = loginResponse.headers.get('Set-Cookie')?.split(';')[0];
      const firstResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks?limit=1`,
        { headers: { Cookie: cookie ?? '' } },
      );
      const first = (await firstResponse.json()) as {
        tasks: { id: string }[];
        total: number;
        nextCursor: string | null;
      };
      assert.equal(firstResponse.status, 200);
      assert.equal(first.total, 2);
      assert.equal(first.tasks.length, 1);
      assert.equal(first.tasks[0]?.id, earlier.id.toString());
      assert.ok(first.nextCursor);
      const secondResponse = await fetch(
        `http://127.0.0.1:${address.port}/tasks?limit=1&cursor=${encodeURIComponent(first.nextCursor)}`,
        { headers: { Cookie: cookie ?? '' } },
      );
      const second = (await secondResponse.json()) as {
        tasks: { id: string }[];
        nextCursor: string | null;
      };
      assert.equal(second.tasks.length, 1);
      assert.equal(second.tasks[0]?.id, later.id.toString());
      assert.equal(second.nextCursor, null);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('stores a hashed refresh token and sends that cookie only to /refresh', async () => {
    const server = app.default.listen(0);
    const email = 'test-session-cookie@test.com';
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const loginResponse = await loginUser(email, server);
      assert.equal(loginResponse.status, 200);
      const setCookies = loginResponse.headers.getSetCookie();
      const access = setCookies.find((line) => line.startsWith('token='));
      const refresh = setCookies.find((line) => line.startsWith('refresh='));
      assert.ok(access);
      assert.ok(refresh);
      assert.match(access, /Path=\//);
      assert.doesNotMatch(access, /Path=\/refresh/);
      assert.match(refresh, /Path=\/refresh/);
      const refreshRaw = refresh.split(';')[0].slice('refresh='.length);
      const token = access.split(';')[0].slice('token='.length);
      const decoded = jwt.decode(token) as { exp: number; iat: number };
      assert.equal(decoded.exp - decoded.iat, 15 * 60);
      const user = await prisma.user.findUnique({ where: { email } });
      const session = await prisma.session.findFirst({
        where: { userId: user?.id },
      });
      assert.equal(
        session?.tokenHash,
        crypto.createHash('sha256').update(refreshRaw).digest('hex'),
      );
      assert.notEqual(session?.tokenHash, refreshRaw);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('a reused refresh token ends its session', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-session-rotate@test.com';
    const cookieValue = (response: Response, name: string) =>
      response.headers
        .getSetCookie()
        .find((line) => line.startsWith(`${name}=`))
        ?.split(';')[0]
        .slice(name.length + 1) ?? '';
    const refreshWith = (raw: string) =>
      fetch(`http://127.0.0.1:${address.port}/refresh`, {
        method: 'POST',
        headers: { Cookie: `refresh=${raw}` },
      });
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const loginResponse = await loginUser(email, server);
      const oldRaw = cookieValue(loginResponse, 'refresh');
      const first = await refreshWith(oldRaw);
      assert.equal(first.status, 200);
      const newRaw = cookieValue(first, 'refresh');
      const newToken = cookieValue(first, 'token');

      const reused = await refreshWith(oldRaw);
      assert.equal(reused.status, 401);

      const rotated = await refreshWith(newRaw);
      assert.equal(rotated.status, 401);
      const me = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: { Cookie: `token=${newToken}` },
      });
      assert.equal(me.status, 401);
      const user = await prisma.user.findUnique({ where: { email } });
      const sessions = await prisma.session.count({
        where: { userId: user?.id },
      });
      assert.equal(sessions, 0);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('a reused refresh token leaves the other browser signed in', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-session-reuse-other@test.com';
    const cookieValue = (response: Response, name: string) =>
      response.headers
        .getSetCookie()
        .find((line) => line.startsWith(`${name}=`))
        ?.split(';')[0]
        .slice(name.length + 1) ?? '';
    const refreshWith = (raw: string) =>
      fetch(`http://127.0.0.1:${address.port}/refresh`, {
        method: 'POST',
        headers: { Cookie: `refresh=${raw}` },
      });
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const firstLogin = await loginUser(email, server);
      const secondLogin = await loginUser(email, server);
      const firstRaw = cookieValue(firstLogin, 'refresh');
      const secondRaw = cookieValue(secondLogin, 'refresh');

      assert.equal((await refreshWith(firstRaw)).status, 200);
      assert.equal((await refreshWith(firstRaw)).status, 401);

      const other = await refreshWith(secondRaw);
      assert.equal(other.status, 200);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('logout in one browser leaves the other session working', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-session-logout@test.com';
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const firstLogin = await loginUser(email, server);
      const secondLogin = await loginUser(email, server);
      const firstToken = firstLogin.headers
        .getSetCookie()
        .find((line) => line.startsWith('token='))
        ?.split(';')[0];
      const secondToken = secondLogin.headers
        .getSetCookie()
        .find((line) => line.startsWith('token='))
        ?.split(';')[0];
      const logoutResponse = await fetch(
        `http://127.0.0.1:${address.port}/logout`,
        {
          method: 'POST',
          headers: { Cookie: firstToken ?? '' },
        },
      );
      assert.equal(logoutResponse.status, 200);
      const firstMe = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: { Cookie: firstToken ?? '' },
      });
      const secondMe = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: { Cookie: secondToken ?? '' },
      });
      assert.equal(firstMe.status, 401);
      assert.equal(secondMe.status, 200);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('answers the same way whether the email has an account', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-reset-missing@test.com';
    const message =
      'If an account exists for that email, a reset link is on its way.';
    try {
      const response = await fetch(
        `http://127.0.0.1:${address.port}/password-reset`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        },
      );
      const body = (await response.json()) as { message?: string };
      assert.equal(response.status, 200);
      assert.equal(body.message, message);
      await passwordResetsSettled();
      assert.equal(resetEmailsFor(email).length, 0);
      const rows = await prisma.passwordReset.count({
        where: { user: { email } },
      });
      assert.equal(rows, 0);
    } finally {
      server.close();
    }
  });

  it('answers 200 for an existing email even when the mail cannot be sent', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-reset-send-fails@test.com';
    const message =
      'If an account exists for that email, a reset link is on its way.';
    const origin = process.env.CORS_ORIGIN;
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      delete process.env.CORS_ORIGIN;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/password-reset`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        },
      );
      const body = (await response.json()) as { message?: string };
      assert.equal(response.status, 200);
      assert.equal(body.message, message);
      await passwordResetsSettled();
      assert.equal(resetEmailsFor(email).length, 0);
      const rows = await prisma.passwordReset.count({
        where: { user: { email } },
      });
      assert.equal(rows, 0);
    } finally {
      if (origin === undefined) {
        delete process.env.CORS_ORIGIN;
      } else {
        process.env.CORS_ORIGIN = origin;
      }
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('a reset link works once and ends every session', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-reset-once@test.com';
    const message =
      'If an account exists for that email, a reset link is on its way.';
    process.env.CORS_ORIGIN ??= 'http://127.0.0.1:3000';
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const firstLogin = await loginUser(email, server);
      const secondLogin = await loginUser(email, server);
      const firstToken = firstLogin.headers
        .getSetCookie()
        .find((line) => line.startsWith('token='))
        ?.split(';')[0];
      const secondToken = secondLogin.headers
        .getSetCookie()
        .find((line) => line.startsWith('token='))
        ?.split(';')[0];
      const requestReset = () =>
        fetch(`http://127.0.0.1:${address.port}/password-reset`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
      const firstRequest = await requestReset();
      const firstBody = (await firstRequest.json()) as { message?: string };
      assert.equal(firstRequest.status, 200);
      assert.equal(firstBody.message, message);
      await passwordResetsSettled();
      const secondRequest = await requestReset();
      assert.equal(secondRequest.status, 200);
      await passwordResetsSettled();
      const mails = resetEmailsFor(email);
      assert.equal(mails.length, 2);
      const firstTokenRaw = new URL(mails[0].url).searchParams.get('token');
      const token = new URL(mails[1].url).searchParams.get('token');
      assert.ok(token);
      assert.notEqual(token, firstTokenRaw);
      const user = await prisma.user.findUnique({ where: { email } });
      const row = await prisma.passwordReset.findFirst({
        where: { userId: user?.id },
      });
      assert.equal(
        row?.tokenHash,
        crypto.createHash('sha256').update(token).digest('hex'),
      );
      assert.notEqual(row?.tokenHash, token);
      const lifeMs = (row?.expiresAt.getTime() ?? 0) - Date.now();
      assert.ok(lifeMs > 55 * 60 * 1000);
      assert.ok(lifeMs < 65 * 60 * 1000);
      const stale = await fetch(
        `http://127.0.0.1:${address.port}/password-reset/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: firstTokenRaw,
            password: 'new-password',
          }),
        },
      );
      assert.equal(stale.status, 400);
      const confirm = await fetch(
        `http://127.0.0.1:${address.port}/password-reset/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password: 'new-password' }),
        },
      );
      assert.equal(confirm.status, 200);
      const again = await fetch(
        `http://127.0.0.1:${address.port}/password-reset/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password: 'another-password' }),
        },
      );
      assert.equal(again.status, 400);
      const firstMe = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: { Cookie: firstToken ?? '' },
      });
      const secondMe = await fetch(`http://127.0.0.1:${address.port}/me`, {
        headers: { Cookie: secondToken ?? '' },
      });
      assert.equal(firstMe.status, 401);
      assert.equal(secondMe.status, 401);
      const oldLogin = await loginUser(email, server);
      assert.equal(oldLogin.status, 401);
      const newLogin = await fetch(`http://127.0.0.1:${address.port}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'new-password' }),
      });
      assert.equal(newLogin.status, 200);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('an expired reset link does not change the password', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    const email = 'test-reset-expired@test.com';
    const raw = 'expired-reset-token';
    try {
      const registered = await registerUser(email, server);
      assert.equal(registered.status, 201);
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) throw new Error('User not found');
      await prisma.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash: crypto.createHash('sha256').update(raw).digest('hex'),
          expiresAt: new Date(Date.now() - 60 * 1000),
        },
      });
      const response = await fetch(
        `http://127.0.0.1:${address.port}/password-reset/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: raw, password: 'new-password' }),
        },
      );
      assert.equal(response.status, 400);
      const login = await loginUser(email, server);
      assert.equal(login.status, 200);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
      server.close();
    }
  });

  it('the sixth reset request in an hour from one address is rejected', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    process.env.CORS_ORIGIN ??= 'http://127.0.0.1:3000';
    const emails: string[] = [];
    try {
      const statuses: number[] = [];
      let blockedBody: { error?: string } = {};
      for (let call = 0; call < 6; call++) {
        const email = `reset-limit-${call}@test.com`;
        emails.push(email);
        await registerUser(email, server);
        const response = await fetch(
          `http://127.0.0.1:${address.port}/password-reset`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-reset-bucket': 'limit',
            },
            body: JSON.stringify({ email }),
          },
        );
        statuses.push(response.status);
        if (response.status === 429) {
          blockedBody = (await response.json()) as { error?: string };
        }
      }
      assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
      assert.equal(
        blockedBody.error,
        'Too many requests, please try again later.',
      );
    } finally {
      await passwordResetsSettled();
      for (const email of emails) {
        await prisma.user.deleteMany({ where: { email } });
      }
      server.close();
    }
  });

  it('health answers without a session and names the request', async () => {
    const server = app.default.listen(0);
    const address = server.address() as AddressInfo;
    try {
      const response = await fetch(`http://127.0.0.1:${address.port}/health`);
      const body = (await response.json()) as { ok?: boolean };
      assert.equal(response.status, 200);
      assert.equal(body.ok, true);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.match(
        response.headers.get('x-request-id') ?? '',
        /^[0-9a-f-]{36}$/i,
      );
      if (process.env.COOKIE_SECURE === 'false') {
        assert.equal(response.headers.get('strict-transport-security'), null);
      }
    } finally {
      server.close();
    }
  });
});
