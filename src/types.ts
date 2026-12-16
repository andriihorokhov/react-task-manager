type TaskStatus = 'all' | 'active' | 'completed';
type Priority = 'low' | 'medium' | 'high';

type Task = {
  id: string;
  projectId?: string;
  projectName?: string;
  name: string;
  description: string;
  completed: boolean;
  priority?: Priority;
  createdAt: Date;
  updatedAt: Date;
  authorId: string;
  deadline: string | null;
};

type Subtask = {
  id: string;
  name: string;
  completed: boolean;
};

type CreateTaskInput = {
  title: string;
  description?: string;
  priority?: Priority;
  deadline?: string | null;
};

type TaskWithSubtasks = {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  description: string;
  completed: boolean;
  priority: Priority;
  deadline: string | null;
  subtasks: Subtask[];
};

type TaskUpdateInput = {
  title?: string;
  description?: string;
  priority?: Priority;
  deadline?: string | null;
  completed?: boolean;
};

type Project = {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  authorId: string;
  tasks: Task[];
};

type ProjectSummary = {
  id: string;
  name: string;
  totalTasks: number;
  completedTasks: number;
  overdueCount: number;
};

export type {
  TaskStatus,
  Priority,
  Task,
  Project,
  ProjectSummary,
  Subtask,
  TaskWithSubtasks,
  CreateTaskInput,
  TaskUpdateInput,
};
