type TaskStatus = 'all' | 'active' | 'completed';
type Priority = 'low' | 'medium' | 'high';

type Task = {
  id: string;
  projectId: string;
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

type TaskWithSubtasks = {
  id: string;
  name: string;
  completed: boolean;
  deadline: string | null;
  subtasks: Subtask[];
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

export type { TaskStatus, Priority, Task, Project, Subtask, TaskWithSubtasks };
