import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSubtasksRequest,
  deleteTaskRequest,
  getTask,
  pollJob,
} from '../api/tasks';
import TaskDetail from './TaskDetail';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'task-1' }),
  useRouter: () => ({ push }),
}));

vi.mock('../api/tasks', () => ({
  getTask: vi.fn(),
  createSubtasksRequest: vi.fn(),
  pollJob: vi.fn(),
  deleteTaskRequest: vi.fn(),
  updateSubtaskCompleted: vi.fn(),
  updateTaskCompleted: vi.fn(),
  updateTaskTitle: vi.fn(),
  updateTaskRequest: vi.fn(),
}));

const mockedGetTask = vi.mocked(getTask);
const mockedCreateSubtasks = vi.mocked(createSubtasksRequest);
const mockedPollJob = vi.mocked(pollJob);
const mockedDelete = vi.mocked(deleteTaskRequest);

function renderTaskDetail() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TaskDetail />
    </QueryClientProvider>,
  );
}

describe('TaskDetail', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetTask.mockResolvedValue({
      id: 'task-1',
      projectId: 'project-1',
      projectName: 'Inbox',
      name: 'Write a report',
      description: '',
      completed: false,
      priority: 'medium',
      deadline: null,
      subtasks: [],
    });
    mockedCreateSubtasks.mockResolvedValue({ jobId: 'job-1' });
    mockedPollJob.mockResolvedValue({
      id: 'job-1',
      status: 'failed',
      error: 'The daily model limit is reached',
    });
  });

  it('shows the failed job error after Break into subtasks', async () => {
    const user = userEvent.setup();
    renderTaskDetail();
    await user.click(
      await screen.findByRole('button', { name: 'Break into subtasks' }),
    );
    expect(
      await screen.findByText('The daily model limit is reached'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveAttribute(
      'href',
      '/projects/project-1',
    );
  });

  it('hides Break into subtasks when the task already has subtasks', async () => {
    mockedGetTask.mockResolvedValue({
      id: 'task-1',
      projectId: 'project-1',
      projectName: 'Inbox',
      name: 'Write a report',
      description: '',
      completed: false,
      priority: 'medium',
      deadline: null,
      subtasks: [
        { id: 'subtask-1', name: 'Call the client', completed: false },
      ],
    });
    renderTaskDetail();
    expect(await screen.findByText('Call the client')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Break into subtasks' }),
    ).not.toBeInTheDocument();
  });

  it('returns to the project after the task is deleted', async () => {
    const user = userEvent.setup();
    mockedDelete.mockResolvedValue({
      id: 'task-1',
      name: 'Write a report',
      description: '',
      completed: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      authorId: '1',
      deadline: null,
    });
    renderTaskDetail();
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(push).toHaveBeenCalledWith('/projects/project-1');
    expect(screen.queryByText('Task not found')).not.toBeInTheDocument();
  });
});
