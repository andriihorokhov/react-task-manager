import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../types';
import TaskList from './TaskList';

function task(id: string, name: string): Task {
  return {
    id,
    name,
    description: '',
    completed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    authorId: '1',
    deadline: null,
  };
}

function List({
  initial,
  onDelete,
}: {
  initial: Task[];
  onDelete?: (id: string) => Promise<boolean>;
}) {
  const [tasks, setTasks] = useState(initial);
  return (
    <TaskList
      tasks={tasks}
      filter="all"
      search=""
      loading={false}
      error={null}
      deletingTask={false}
      deletingTaskError={null}
      deletingId={null}
      editingTask={false}
      editingTaskError={null}
      editingId={null}
      toggleCompleteLoading={false}
      toggleCompleteTaskError={null}
      toggleCompleteId={null}
      toggleComplete={vi.fn()}
      editTask={vi.fn(async () => true)}
      deleteTask={async (id) => {
        const removed = onDelete ? await onDelete(id) : true;
        if (removed === false) return false;
        setTasks((current) => current.filter((item) => item.id !== id));
        return true;
      }}
    />
  );
}

async function deleteAndConfirm(
  user: ReturnType<typeof userEvent.setup>,
  row: number,
) {
  await user.click(screen.getAllByRole('button', { name: 'Delete' })[row]);
  await user.click(screen.getByRole('button', { name: 'Delete task' }));
}

describe('TaskList delete focus', () => {
  afterEach(() => {
    cleanup();
  });
  it('moves focus to the next row', async () => {
    const user = userEvent.setup();
    render(
      <List
        initial={[task('1', 'First'), task('2', 'Second'), task('3', 'Third')]}
      />,
    );
    await deleteAndConfirm(user, 1);
    expect(document.activeElement).toHaveTextContent('Third');
  });

  it('moves focus to the previous row when the last task is deleted', async () => {
    const user = userEvent.setup();
    render(<List initial={[task('1', 'First'), task('2', 'Second')]} />);
    await deleteAndConfirm(user, 1);
    expect(document.activeElement).toHaveTextContent('First');
  });

  it('moves focus to the empty state when the only task is deleted', async () => {
    const user = userEvent.setup();
    render(<List initial={[task('1', 'Only')]} />);
    await deleteAndConfirm(user, 0);
    expect(document.activeElement).toHaveTextContent(
      'No tasks found. Add a new task to get started.',
    );
  });

  it('leaves focus where it is when delete fails', async () => {
    const user = userEvent.setup();
    render(
      <List
        initial={[task('1', 'First'), task('2', 'Second')]}
        onDelete={async () => false}
      />,
    );
    await deleteAndConfirm(user, 0);
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(document.activeElement?.closest('li')).toHaveTextContent('First');
  });

  it('keeps the task and returns focus to its Delete button on Cancel', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn(async () => true);
    render(
      <List
        initial={[task('1', 'First'), task('2', 'Second')]}
        onDelete={onDelete}
      />,
    );
    const deleteButton = screen.getAllByRole('button', { name: 'Delete' })[0];
    await user.click(deleteButton);
    expect(document.activeElement).toHaveTextContent('Cancel');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('First')).toBeInTheDocument();
    expect(document.activeElement).toBe(deleteButton);
  });
});
