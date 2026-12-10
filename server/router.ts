import { Router } from 'express';
import { health } from './health.ts';
import {
  createTask,
  getTask,
  createSubtasks,
  createSubtask,
  deleteSubtask,
  getJob,
  getTasks,
  getProjects,
  updateTask,
  updateSubtask,
  deleteTask,
  registerUser,
  loginUser,
  logoutUser,
  refreshSession,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getMe,
  getOverview,
  postDemo,
  requestPasswordReset,
  resetPassword,
} from './controller.ts';
import {
  getErrorMiddleware,
  getTokenMiddleware,
  rateLimitMiddleware,
  demoRateLimitMiddleware,
  registerRateLimitMiddleware,
  resetRateLimitMiddleware,
} from './middleware.ts';
import type { ErrorRequestHandler } from 'express';
const router = Router();
router.get('/health', health);
router.get('/me', getTokenMiddleware, getMe);
router.get('/overview', getTokenMiddleware, getOverview);
router.post('/demo', demoRateLimitMiddleware, postDemo);
router.get('/projects', getTokenMiddleware, getProjects);
router.post('/projects', getTokenMiddleware, createProject);
router.get('/projects/:id', getTokenMiddleware, getProject);
router.patch('/projects/:id', getTokenMiddleware, updateProject);
router.delete('/projects/:id', getTokenMiddleware, deleteProject);
router.get('/tasks', getTokenMiddleware, getTasks);
router.get('/tasks/:id', getTokenMiddleware, getTask);
router.post('/tasks/:id/subtasks', getTokenMiddleware, createSubtasks);
router.post(
  '/tasks/:taskId/subtasks/manual',
  getTokenMiddleware,
  createSubtask,
);
router.get('/tasks/:taskId/jobs/:id', getTokenMiddleware, getJob);
router.post('/projects/:id/tasks', getTokenMiddleware, createTask);
router.patch('/tasks/:id', getTokenMiddleware, updateTask);
router.patch('/tasks/:taskId/subtasks/:id', getTokenMiddleware, updateSubtask);
router.delete('/tasks/:taskId/subtasks/:id', getTokenMiddleware, deleteSubtask);
router.delete('/tasks/:id', getTokenMiddleware, deleteTask);
router.post('/register', registerRateLimitMiddleware, registerUser);
router.post('/login', rateLimitMiddleware, loginUser);
router.post('/password-reset', resetRateLimitMiddleware, requestPasswordReset);
router.post('/password-reset/confirm', resetPassword);
router.post('/refresh', refreshSession);
router.post('/logout', logoutUser);
router.use(getErrorMiddleware as ErrorRequestHandler);
export default router;
