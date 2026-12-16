import type { Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import { scrypt, timingSafeEqual } from 'node:crypto';
import {
  getTaskPrisma,
  createSubtasksJobPrisma,
  getJobPrisma,
  getTasksPrisma,
  getProjectsPrisma,
  getProjectPrisma,
  updateProjectPrisma,
  deleteProjectPrisma,
  createProjectPrisma,
  createTaskPrisma,
  updateTaskPrisma,
  updateSubtaskPrisma,
  createSubtaskPrisma,
  deleteSubtaskPrisma,
  deleteTaskPrisma,
  registerUserPrisma,
  loginUserPrisma,
  getMePrisma,
  getOverviewPrisma,
  postDemoPrisma,
} from './tasks.ts';
import { enqueueSubtasksJob } from './worker.ts';
import {
  endSession,
  readCookie,
  rotateSession,
  setAuthCookies,
  startSession,
} from './session.ts';
import { applyPasswordReset, queuePasswordReset } from './passwordReset.ts';
const formatDeadline = (deadline: Date | null) => {
  if (!deadline) return null;
  return deadline.toISOString().slice(0, 10);
};
const toDeadline = (deadline: string | null | undefined) => {
  if (deadline === undefined) return undefined;
  if (deadline === null) return null;
  return new Date(deadline);
};
const createTaskSchema = z.object({
  priority: z.enum(['low', 'medium', 'high']).optional(),
  title: z.string(),
  description: z.string().optional(),
  deadline: z.iso.date().nullable().optional(),
});
const updateSubtaskSchema = z.object({
  completed: z.boolean(),
});
const createSubtaskSchema = z.object({
  name: z.string().trim().min(1).max(200),
});
const updateTaskSchema = z.object({
  priority: z.enum(['low', 'medium', 'high']).optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  completed: z.boolean().optional(),
  deadline: z.iso.date().nullable().optional(),
});
const createProjectSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
});
const getProjectSchema = z.object({
  id: z.string(),
});
const updateProjectSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
});
const registerUserSchema = z.object({
  email: z.string().email(),
  name: z.string().trim().min(1).max(50),
  password: z.string().min(8),
});
const loginUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
const requestPasswordResetSchema = z.object({
  email: z.string().email(),
});
const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});
const passwordResetMessage =
  'If an account exists for that email, a reset link is on its way.';
const overviewQuerySchema = z.object({
  today: z.iso.date(),
});
const projectsQuerySchema = z.object({
  today: z.iso.date().optional(),
});

const getOverview = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { today } = overviewQuerySchema.parse(req.query);
  const overview = await getOverviewPrisma(user.userId, today);
  res.status(200).json({
    overdue: overview.overdueTasks.map((task) => ({
      id: task.id.toString(),
      name: task.name,
      priority: task.priority,
      deadline: formatDeadline(task.deadline),
      projectId: task.project.id.toString(),
      projectName: task.project.name,
    })),
    upcoming: overview.upcomingTasks.map((task) => ({
      id: task.id.toString(),
      name: task.name,
      priority: task.priority,
      deadline: formatDeadline(task.deadline),
      projectId: task.project.id.toString(),
      projectName: task.project.name,
    })),
    projects: overview.projects.map((project) => ({
      id: project.id.toString(),
      name: project.name,
      totalTasks: project.totalTasks,
      completedTasks: project.completedTasks,
      overdueCount: project.overdueCount,
    })),
  });
};

const getMe = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const me = await getMePrisma(user?.userId);
  res.status(200).json(me);
};
const postDemo = async (req: Request, res: Response) => {
  const user = await postDemoPrisma();
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  await startSession(res, user.id);
  res.status(200).json({ message: 'Demo data created successfully' });
};
const getProjects = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  const { today } = projectsQuerySchema.parse(req.query);
  const projects = await getProjectsPrisma(user?.userId, today);
  res.status(200).json(projects);
};
const createProject = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const project = createProjectSchema.parse(req.body);
  const newProject = await createProjectPrisma(
    user?.userId,
    project.name,
    project.description,
  );
  if (!newProject) {
    return res.status(404).json({ error: 'User not found' });
  }
  const ProjectResponse = {
    id: newProject.id.toString(),
    name: newProject.name,
    description: newProject.description,
  };
  res.status(201).json(ProjectResponse);
};
const getProject = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = getProjectSchema.parse(req.params);
  const project = await getProjectPrisma(user?.userId, parseInt(id as string));
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  const ProjectResponse = {
    id: project.id.toString(),
    name: project.name,
    description: project.description,
    tasks: project.tasks.map((task) => ({
      id: task.id.toString(),
      name: task.name,
      description: task.description,
      published: task.published,
      priority: task.priority,
      deadline: formatDeadline(task.deadline),
    })),
  };
  res.status(200).json(ProjectResponse);
  return project;
};
const updateProject = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = req.params;
  const project = updateProjectSchema.parse(req.body);
  const updatedProject = await updateProjectPrisma(
    user?.userId,
    parseInt(id as string),
    project.name,
    project.description,
  );
  if (!updatedProject) {
    return res.status(404).json({ error: 'Project not found' });
  }
  const ProjectResponse = {
    id: updatedProject.id.toString(),
    name: updatedProject.name,
    description: updatedProject.description,
  };
  res.status(200).json(ProjectResponse);
};
const deleteProject = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = req.params;
  const deletedProject = await deleteProjectPrisma(
    user?.userId,
    parseInt(id as string),
  );
  if (!deletedProject) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.status(200).json({ message: 'Project deleted successfully' });
};
const getTask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = getProjectSchema.parse(req.params);
  const taskId = parseInt(id, 10);
  const task = await getTaskPrisma(user.userId, taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.status(200).json({
    id: task.id.toString(),
    name: task.name,
    description: task.description,
    completed: task.published,
    priority: task.priority,
    deadline: formatDeadline(task.deadline),
    projectId: task.project.id.toString(),
    projectName: task.project.name,
    subtasks: task.subtasks.map((subtask) => ({
      id: subtask.id.toString(),
      name: subtask.name,
      completed: subtask.completed,
    })),
  });
};
const createSubtasks = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = getProjectSchema.parse(req.params);
  const taskId = parseInt(id, 10);
  const created = await createSubtasksJobPrisma(user.userId, taskId);
  if (!created.ok && created.reason === 'not_found') {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (!created.ok && created.reason === 'limited') {
    return res.status(429).json({ error: 'Too many job requests' });
  }
  if (!created.ok && created.reason === 'pending') {
    return res.status(409).json({ error: 'A breakdown is already running' });
  }
  if (!created.ok) {
    return res.status(409).json({ error: 'This task already has subtasks' });
  }
  res.status(202).json({ jobId: created.job.id.toString() });
  enqueueSubtasksJob(created.job.id);
};
const getJob = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const taskId = parseInt(req.params.taskId as string, 10);
  const jobId = parseInt(req.params.id as string, 10);
  const job = await getJobPrisma(user.userId, taskId, jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.status(200).json({
    id: job.id.toString(),
    status: job.status,
    error: job.error,
  });
};
const decodeTaskCursor = (raw: string) => {
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString()) as {
      deadline?: unknown;
      id?: unknown;
    };
    if (typeof parsed.id !== 'number' || !Number.isInteger(parsed.id)) {
      return null;
    }
    if (parsed.deadline !== null && typeof parsed.deadline !== 'string') {
      return null;
    }
    return { deadline: parsed.deadline, id: parsed.id };
  } catch {
    return null;
  }
};

const encodeTaskCursor = (deadline: string | null, id: number) =>
  Buffer.from(JSON.stringify({ deadline, id })).toString('base64url');

const getTasks = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  const status =
    req.query.status === 'active' || req.query.status === 'completed'
      ? req.query.status
      : 'all';
  const search =
    typeof req.query.search === 'string' && req.query.search.trim() !== ''
      ? req.query.search
      : undefined;
  const projectId =
    typeof req.query.projectId === 'string' &&
    req.query.projectId.trim() !== '' &&
    !Number.isNaN(Number(req.query.projectId))
      ? Number(req.query.projectId)
      : undefined;
  const limit =
    typeof req.query.limit === 'string' && req.query.limit !== ''
      ? Number(req.query.limit)
      : 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ error: 'Invalid request body' });
  }
  const cursor =
    typeof req.query.cursor === 'string' && req.query.cursor !== ''
      ? decodeTaskCursor(req.query.cursor)
      : undefined;
  if (req.query.cursor && !cursor) {
    return res.status(400).json({ error: 'Invalid request body' });
  }
  const page = await getTasksPrisma(
    user?.userId,
    status,
    search ? search.trim() : undefined,
    projectId,
    cursor ?? undefined,
    limit,
  );
  const pageTasks = page.tasks.slice(0, limit);
  const last = pageTasks[pageTasks.length - 1];
  const TasksResponse = pageTasks.map((task) => ({
    id: task.id.toString(),
    name: task.name,
    completed: task.published,
    priority: task.priority,
    deadline: formatDeadline(task.deadline),
    projectId: task.project.id.toString(),
    projectName: task.project.name,
  }));
  res.status(200).json({
    tasks: TasksResponse,
    total: page.total,
    nextCursor:
      page.tasks.length > limit && last
        ? encodeTaskCursor(formatDeadline(last.deadline), last.id)
        : null,
  });
};
const createTask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = req.params;
  if (!id) {
    return res.status(404).json({ error: 'Project not found' });
  }
  const projectId = parseInt(id as string);
  const task = createTaskSchema.parse(req.body);
  const newTask = await createTaskPrisma(
    user?.userId,
    task.title,
    projectId,
    task.description,
    task.priority,
    toDeadline(task.deadline),
  );
  if (!newTask) {
    return res.status(404).json({ error: 'User or project not found' });
  }
  const TaskResponse = {
    id: newTask.id.toString(),
    title: newTask.name,
    completed: newTask.published,
    priority: newTask.priority,
    deadline: formatDeadline(newTask.deadline),
  };

  res.status(201).json(TaskResponse);
};
const updateTask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = req.params;
  const task = updateTaskSchema.parse(req.body);

  const updatedTask = await updateTaskPrisma(
    user?.userId,
    parseInt(id as string),
    task.title,
    task.completed,
    task.description,
    task.priority,
    toDeadline(task.deadline),
  );
  if (!updatedTask) {
    return res.status(404).json({ error: 'Task not found' });
  }
  const TaskResponse = {
    id: updatedTask.id.toString(),
    title: updatedTask.name,
    description: updatedTask.description,
    completed: updatedTask.published,
    priority: updatedTask.priority,
    deadline: formatDeadline(updatedTask.deadline),
  };
  res.status(200).json(TaskResponse);
};
const updateSubtask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const taskId = parseInt(req.params.taskId as string, 10);
  const subtaskId = parseInt(req.params.id as string, 10);
  const body = updateSubtaskSchema.parse(req.body);
  const subtask = await updateSubtaskPrisma(
    user.userId,
    taskId,
    subtaskId,
    body.completed,
  );
  if (!subtask) {
    return res.status(404).json({ error: 'Subtask not found' });
  }
  res.status(200).json({
    id: subtask.id.toString(),
    name: subtask.name,
    completed: subtask.completed,
  });
};
const createSubtask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const taskId = parseInt(req.params.taskId as string, 10);
  const body = createSubtaskSchema.parse(req.body);
  const subtask = await createSubtaskPrisma(user.userId, taskId, body.name);
  if (!subtask) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.status(201).json({
    id: subtask.id.toString(),
    name: subtask.name,
    completed: subtask.completed,
  });
};
const deleteSubtask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const taskId = parseInt(req.params.taskId as string, 10);
  const subtaskId = parseInt(req.params.id as string, 10);
  const deleted = await deleteSubtaskPrisma(user.userId, taskId, subtaskId);
  if (!deleted) {
    return res.status(404).json({ error: 'Subtask not found' });
  }
  res.status(200).json({ message: 'Subtask deleted' });
};
const deleteTask = async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { userId?: number } }).user;
  if (!user?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { id } = req.params;
  const deletedTask = await deleteTaskPrisma(
    user?.userId,
    parseInt(id as string),
  );
  if (!deletedTask) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.status(200).json({ message: 'Task deleted successfully' });
};
const registerUser = async (req: Request, res: Response) => {
  const { email, name, password } = registerUserSchema.parse(req.body);
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = await new Promise<string>((resolve, reject) => {
    scrypt(password, salt, 32, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey.toString('hex'));
    });
  });
  await registerUserPrisma(email, name, `${passwordHash}:${salt}`);

  res.status(201).json({ message: 'User registered successfully' });
};
const loginUser = async (req: Request, res: Response) => {
  const { email, password } = loginUserSchema.parse(req.body);
  const user = await loginUserPrisma(email);
  if (!user) {
    const salt = crypto.randomBytes(16).toString('hex');
    await new Promise<string>((resolve, reject) => {
      scrypt(password, salt, 32, (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey.toString('hex'));
      });
    });
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const [hash, salt] = user.password.split(':');
  const passwordMatch = await new Promise<boolean>((resolve, reject) => {
    scrypt(password, salt, 32, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(timingSafeEqual(derivedKey, Buffer.from(hash, 'hex')));
    });
  });
  if (!passwordMatch)
    return res.status(401).json({ message: 'Invalid credentials' });
  await startSession(res, user.id);
  res.status(200).json();
};
const refreshSession = async (req: Request, res: Response) => {
  const refreshRaw = readCookie(req, 'refresh');
  if (!refreshRaw) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const next = await rotateSession(refreshRaw);
  if (!next) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  setAuthCookies(res, next.userId, next.sessionId, next.refreshRaw);
  res.status(200).json();
};
const logoutUser = async (req: Request, res: Response) => {
  await endSession(req, res);
  res.status(200).json({ message: 'User logged out successfully' });
};
const requestPasswordReset = async (req: Request, res: Response) => {
  const { email } = requestPasswordResetSchema.parse(req.body);
  res.status(200).json({ message: passwordResetMessage });
  queuePasswordReset(email);
};
const resetPassword = async (req: Request, res: Response) => {
  const { token, password } = resetPasswordSchema.parse(req.body);
  const updated = await applyPasswordReset(token, password);
  if (!updated) {
    return res
      .status(400)
      .json({ error: 'This reset link is invalid or has expired' });
  }
  res.status(200).json({ message: 'Password updated' });
};
export {
  getTask,
  createSubtasks,
  getJob,
  getTasks,
  createTask,
  updateTask,
  updateSubtask,
  createSubtask,
  deleteSubtask,
  deleteTask,
  registerUser,
  loginUser,
  refreshSession,
  createProject,
  logoutUser,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  getMe,
  getOverview,
  postDemo,
  requestPasswordReset,
  resetPassword,
};
