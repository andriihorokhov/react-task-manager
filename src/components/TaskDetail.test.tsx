import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSubtasksRequest, getTask, pollJob } from '../api/tasks';
import TaskDetail from './TaskDetail';

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'task-1' }),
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
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetTask.mockResolvedValue({
      id: 'task-1',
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
      await screen.findByText('Error: The daily model limit is reached'),
    ).toBeInTheDocument();
  });
});
