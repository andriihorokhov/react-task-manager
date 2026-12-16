import prisma from './db.ts';
import type { Priority } from '../prisma/generated/enums.ts';
import { demoUserName, buildDemoData } from '../prisma/demo-data.ts';
import crypto from 'node:crypto';
type ProjectCounts = {
  totalTasks: number;
  completedTasks: number;
  overdueCount: number;
};

const noTasks: ProjectCounts = {
  totalTasks: 0,
  completedTasks: 0,
  overdueCount: 0,
};

// One grouped query instead of loading every task: Postgres counts, Node only reads three numbers per project.
const countProjectTasks = async (userId: number, today?: string) => {
  const rows = await prisma.$queryRaw<
    { projectId: number; total: bigint; completed: bigint; overdue: bigint }[]
  >`
    SELECT t."projectId",
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE t.published) AS completed,
      COUNT(*) FILTER (
        WHERE NOT t.published
          AND t.deadline < COALESCE(${today ?? null}::date, CURRENT_DATE)
      ) AS overdue
    FROM "Task" t
    JOIN "Project" p ON p.id = t."projectId"
    WHERE p."authorId" = ${userId}
    GROUP BY t."projectId"
  `;
  return new Map<number, ProjectCounts>(
    rows.map((row) => [
      row.projectId,
      {
        totalTasks: Number(row.total),
        completedTasks: Number(row.completed),
        overdueCount: Number(row.overdue),
      },
    ]),
  );
};

const getProjectsPrisma = async (userId?: number, today?: string) => {
  if (!userId) {
    return [];
  }
  const [projects, counts] = await Promise.all([
    prisma.project.findMany({
      where: { authorId: userId },
      select: {
        id: true,
        name: true,
        authorId: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    countProjectTasks(userId, today),
  ]);
  return projects.map((project) => ({
    ...project,
    ...(counts.get(project.id) ?? noTasks),
  }));
};
const createProjectPrisma = async (
  userId: number,
  name: string,
  description?: string,
) => {
  if (!userId) {
    return null;
  }
  const newProject = await prisma.project.create({
    data: {
      name,
      description: description ?? '',
      authorId: userId,
    },
    select: {
      id: true,
      name: true,
      description: true,
    },
  });
  return newProject;
};
const getProjectPrisma = async (userId: number, projectId: number) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, authorId: userId },
    select: {
      id: true,
      name: true,
      description: true,
      tasks: true,
    },
  });
  return project;
};
const updateProjectPrisma = async (
  userId: number,
  projectId: number,
  name?: string,
  description?: string,
) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, authorId: userId },
    select: {
      id: true,
      name: true,
      description: true,
    },
  });
  if (!project) {
    return null;
  }
  const updatedProject = await prisma.project.update({
    where: { id: projectId },
    data: {
      name: name ?? project.name,
      description: description ?? project.description,
    },
    select: {
      id: true,
      name: true,
      description: true,
    },
  });
  return updatedProject;
};
const deleteProjectPrisma = async (userId: number, projectId: number) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, authorId: userId },
  });
  if (!project) {
    return null;
  }
  await prisma.project.delete({ where: { id: projectId } });
  return true;
};
const getTaskPrisma = async (userId: number, taskId: number) => {
  return prisma.task.findFirst({
    where: { id: taskId, authorId: userId },
    select: {
      id: true,
      name: true,
      description: true,
      published: true,
      priority: true,
      deadline: true,
      project: {
        select: { id: true, name: true },
      },
      subtasks: {
        orderBy: { id: 'asc' },
        select: {
          id: true,
          name: true,
          completed: true,
        },
      },
    },
  });
};
const createSubtasksPrisma = async (
  userId: number,
  taskId: number,
  names: string[],
) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, authorId: userId },
    select: { id: true },
  });
  if (!task) {
    return null;
  }
  return prisma.subtask.createManyAndReturn({
    data: names.map((name) => ({
      name,
      taskId,
      completed: false,
    })),
    select: {
      id: true,
      name: true,
      completed: true,
    },
  });
};
const JOBS_PER_USER_PER_MINUTE = 5;

const createSubtasksJobPrisma = async (userId: number, taskId: number) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, authorId: userId },
    select: {
      id: true,
      _count: { select: { subtasks: true } },
    },
  });
  if (!task) {
    return { ok: false as const, reason: 'not_found' as const };
  }
  if (task._count.subtasks > 0) {
    return { ok: false as const, reason: 'exists' as const };
  }
  const inFlight = await prisma.job.count({
    where: {
      taskId,
      status: { in: ['pending', 'running'] },
    },
  });
  if (inFlight > 0) {
    return { ok: false as const, reason: 'pending' as const };
  }
  const recentJobs = await prisma.job.count({
    where: {
      createdAt: { gte: new Date(Date.now() - 60_000) },
      task: { authorId: userId },
    },
  });
  if (recentJobs >= JOBS_PER_USER_PER_MINUTE) {
    return { ok: false as const, reason: 'limited' as const };
  }
  const job = await prisma.job.create({
    data: { taskId },
    select: {
      id: true,
      status: true,
      taskId: true,
    },
  });
  return { ok: true as const, job };
};
const getJobPrisma = async (userId: number, taskId: number, jobId: number) => {
  return prisma.job.findFirst({
    where: {
      id: jobId,
      taskId,
      task: { authorId: userId },
    },
    select: {
      id: true,
      status: true,
      error: true,
    },
  });
};
const claimJobPrisma = async (jobId: number) => {
  const claimed = await prisma.job.updateMany({
    where: { id: jobId, status: 'pending' },
    data: { status: 'running' },
  });
  if (claimed.count === 0) {
    return null;
  }
  return prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      task: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};
const failJobPrisma = async (jobId: number, error: string) => {
  return prisma.job.update({
    where: { id: jobId },
    data: {
      status: 'failed',
      error,
    },
  });
};
const completeJobWithSubtasksPrisma = async (
  jobId: number,
  taskId: number,
  names: string[],
) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.subtask.count({ where: { taskId } });
    if (existing > 0) {
      return tx.job.update({
        where: { id: jobId },
        data: {
          status: 'failed',
          error: 'This task already has subtasks',
        },
      });
    }
    await tx.subtask.createMany({
      data: names.map((name) => ({
        name,
        taskId,
        completed: false,
      })),
    });
    return tx.job.update({
      where: { id: jobId },
      data: {
        status: 'completed',
        error: null,
      },
    });
  });
};
const taskListWhere = (
  userId: number,
  published: 'all' | 'active' | 'completed',
  search?: string,
  projectId?: number,
) => ({
  authorId: userId,
  ...(projectId !== undefined ? { projectId } : {}),
  published:
    published === 'all' ? undefined : published === 'active' ? false : true,
  name: search ? { contains: search, mode: 'insensitive' as const } : undefined,
});

const cursorWhere = (cursor: { deadline: string | null; id: number }) => {
  if (cursor.deadline === null) {
    return { deadline: null, id: { gt: cursor.id } };
  }
  const deadline = new Date(cursor.deadline);
  return {
    OR: [
      { deadline: { gt: deadline } },
      { deadline, id: { gt: cursor.id } },
      { deadline: null },
    ],
  };
};

const getTasksPrisma = async (
  userId?: number,
  published: 'all' | 'active' | 'completed' = 'all',
  search?: string,
  projectId?: number,
  cursor?: { deadline: string | null; id: number },
  limit = 20,
) => {
  if (!userId) {
    return { tasks: [], total: 0 };
  }
  const where = taskListWhere(userId, published, search, projectId);
  const [total, tasks] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where: cursor ? { AND: [where, cursorWhere(cursor)] } : where,
      orderBy: [{ deadline: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
      take: limit + 1,
      select: {
        id: true,
        name: true,
        published: true,
        authorId: true,
        priority: true,
        deadline: true,
        project: { select: { id: true, name: true } },
      },
    }),
  ]);
  return { tasks, total };
};
const createTaskPrisma = async (
  userId: number,
  title: string,
  projectId: number,
  description?: string,
  priority?: Priority,
  deadline?: Date | null,
) => {
  const project = await prisma.project.findFirst({
    where: {
      authorId: userId,
      id: projectId,
    },
    select: {
      id: true,
    },
  });
  if (!project?.id) {
    return null;
  }
  const newTask = await prisma.task.create({
    data: {
      name: title,
      published: false,
      projectId: project.id,
      authorId: userId,
      description: description ?? '',
      priority: priority,
      deadline: deadline,
    },
    select: {
      id: true,
      name: true,
      description: true,
      published: true,
      projectId: true,
      authorId: true,
      priority: true,
      deadline: true,
    },
  });
  return newTask;
};
const updateTaskPrisma = async (
  userId: number,
  taskId: number,
  title?: string,
  published?: boolean,
  description?: string,
  priority?: Priority,
  deadline?: Date | null,
) => {
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      authorId: userId,
    },
    select: {
      id: true,
      name: true,
      description: true,
      published: true,
      priority: true,
      deadline: true,
    },
  });
  if (!task) {
    return null;
  }
  const updatedTask = await prisma.task.update({
    where: { id: taskId },
    data: {
      name: title ?? task.name,
      published: published ?? task.published,
      description: description === undefined ? task.description : description,
      priority: priority ?? task.priority,
      deadline: deadline === undefined ? task.deadline : deadline,
    },
    select: {
      id: true,
      name: true,
      description: true,
      published: true,
      priority: true,
      deadline: true,
    },
  });
  return updatedTask;
};
const updateSubtaskPrisma = async (
  userId: number,
  taskId: number,
  subtaskId: number,
  completed: boolean,
) => {
  const subtask = await prisma.subtask.findFirst({
    where: {
      id: subtaskId,
      taskId,
      task: { authorId: userId },
    },
    select: { id: true },
  });
  if (!subtask) {
    return null;
  }
  return prisma.subtask.update({
    where: { id: subtaskId },
    data: { completed },
    select: {
      id: true,
      name: true,
      completed: true,
    },
  });
};
const createSubtaskPrisma = async (
  userId: number,
  taskId: number,
  name: string,
) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, authorId: userId },
    select: { id: true },
  });
  if (!task) {
    return null;
  }
  return prisma.subtask.create({
    data: {
      name,
      taskId,
      completed: false,
    },
    select: {
      id: true,
      name: true,
      completed: true,
    },
  });
};
const deleteSubtaskPrisma = async (
  userId: number,
  taskId: number,
  subtaskId: number,
) => {
  const subtask = await prisma.subtask.findFirst({
    where: {
      id: subtaskId,
      taskId,
      task: { authorId: userId },
    },
    select: { id: true },
  });
  if (!subtask) {
    return null;
  }
  await prisma.subtask.delete({ where: { id: subtaskId } });
  return true;
};
const deleteTaskPrisma = async (userId: number, taskId: number) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, authorId: userId },
  });
  if (!task) {
    return null;
  }
  await prisma.task.delete({ where: { id: taskId } });
  return true;
};
const getMePrisma = async (userId: number) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
    },
  });
  return user;
};
const registerUserPrisma = async (
  email: string,
  name: string,
  password: string,
) => {
  const user = await prisma.user.create({
    data: {
      email,
      name: name,
      password: password,
    },
  });
  return user;
};
const loginUserPrisma = async (email: string) => {
  const user = await prisma.user.findFirst({
    where: { email },
  });
  if (!user) {
    return null;
  }
  return user;
};
const parseOverviewDay = (today: string) => new Date(`${today}T00:00:00.000Z`);

const getOverviewPrisma = async (userId: number, today: string) => {
  const todayDate = parseOverviewDay(today);
  const withinSevenDays = new Date(todayDate);
  withinSevenDays.setUTCDate(withinSevenDays.getUTCDate() + 7);

  const overdueTasks = await prisma.task.findMany({
    where: {
      authorId: userId,
      published: false,
      deadline: { lt: todayDate },
    },
    orderBy: [{ deadline: 'asc' }],
    take: 5,
    select: {
      id: true,
      name: true,
      priority: true,
      deadline: true,
      project: { select: { id: true, name: true } },
    },
  });

  const upcomingTasks = await prisma.task.findMany({
    where: {
      authorId: userId,
      published: false,
      deadline: { gt: todayDate, lte: withinSevenDays },
    },
    orderBy: [{ deadline: 'asc' }, { priority: 'desc' }],
    take: 5,
    select: {
      id: true,
      name: true,
      priority: true,
      deadline: true,
      project: { select: { id: true, name: true } },
    },
  });

  const [projects, counts] = await Promise.all([
    prisma.project.findMany({
      where: { authorId: userId },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    countProjectTasks(userId, today),
  ]);

  const projectSummaries = projects.map((project) => ({
    id: project.id,
    name: project.name,
    ...(counts.get(project.id) ?? noTasks),
  }));

  return { overdueTasks, upcomingTasks, projects: projectSummaries };
};

const postDemoPrisma = async () => {
  await prisma.user.deleteMany({
    where: {
      email: { startsWith: 'demo-' },
      projects: {
        some: {
          createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      },
    },
  });
  const emailRandomPrefix = Math.random().toString(36).substring(2, 15);
  const user = await registerUserPrisma(
    `demo-${emailRandomPrefix}@example.com`,
    demoUserName,
    crypto.randomBytes(32).toString('hex'),
  );
  if (!user) {
    return null;
  }

  const projects = buildDemoData(new Date());
  for (const project of projects) {
    await prisma.project.create({
      data: {
        name: project.name,
        description: project.description,
        authorId: user.id,
        tasks: {
          create: project.tasks.map((task) => ({
            name: task.name,
            description: task.description,
            published: task.completed,
            priority: task.priority,
            deadline: task.deadline,
            authorId: user.id,
          })),
        },
      },
    });
  }
  return user;
};
export {
  getTaskPrisma,
  createSubtasksPrisma,
  createSubtasksJobPrisma,
  getJobPrisma,
  claimJobPrisma,
  failJobPrisma,
  completeJobWithSubtasksPrisma,
  getTasksPrisma,
  createTaskPrisma,
  updateTaskPrisma,
  updateSubtaskPrisma,
  createSubtaskPrisma,
  deleteSubtaskPrisma,
  deleteTaskPrisma,
  registerUserPrisma,
  loginUserPrisma,
  getProjectsPrisma,
  createProjectPrisma,
  getProjectPrisma,
  updateProjectPrisma,
  deleteProjectPrisma,
  getMePrisma,
  getOverviewPrisma,
  postDemoPrisma,
};
