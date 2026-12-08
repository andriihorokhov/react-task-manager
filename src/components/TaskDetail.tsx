'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import TaskDetailFields from './TaskDetailFields';
import {
  createSubtasksRequest,
  pollJob,
  deleteTaskRequest,
  getTask,
  updateSubtaskCompleted,
  updateTaskCompleted,
  updateTaskRequest,
} from '../api/tasks';
import Button from './Button';
import type { TaskUpdateInput } from '../types';

export default function TaskDetail() {
  const params = useParams();
  const id = params.id as string;
  const queryClient = useQueryClient();
  const {
    data: task,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['task', id],
    queryFn: () => getTask(id),
  });

  const [updatingTask, setUpdatingTask] = useState(false);
  const [updatingTaskError, setUpdatingTaskError] = useState<string | null>(
    null,
  );
  const [toggleCompleteLoading, setToggleCompleteLoading] = useState(false);
  const [toggleCompleteTaskError, setToggleCompleteTaskError] = useState<
    string | null
  >(null);
  const [deletingTask, setDeletingTask] = useState(false);
  const [deletingTaskError, setDeletingTaskError] = useState<string | null>(
    null,
  );
  const [subtaskError, setSubtaskError] = useState<string | null>(null);
  const [breakingTask, setBreakingTask] = useState(false);

  const breakIntoSubtasks = async () => {
    try {
      setBreakingTask(true);
      setSubtaskError(null);
      const { jobId } = await createSubtasksRequest(id);
      const job = await pollJob(id, jobId);
      if (job.status === 'failed') {
        throw new Error(job.error ?? 'The job failed');
      }
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
    } catch (breakError) {
      setSubtaskError(
        breakError instanceof Error ? breakError.message : 'An error occurred',
      );
    } finally {
      setBreakingTask(false);
    }
  };

  const toggleSubtask = async (subtaskId: string, completed: boolean) => {
    try {
      setSubtaskError(null);
      await updateSubtaskCompleted(id, subtaskId, completed);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
    } catch (subtaskUpdateError) {
      setSubtaskError(
        subtaskUpdateError instanceof Error
          ? subtaskUpdateError.message
          : 'An error occurred',
      );
    }
  };

  const updateTask = async (input: TaskUpdateInput) => {
    try {
      setUpdatingTask(true);
      setUpdatingTaskError(null);
      await updateTaskRequest(id, input);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
      setUpdatingTask(false);
      return true;
    } catch (editError) {
      setUpdatingTaskError(
        editError instanceof Error ? editError.message : 'An error occurred',
      );
      setUpdatingTask(false);
      return false;
    }
  };

  const toggleComplete = async () => {
    if (!task) return;
    try {
      setToggleCompleteLoading(true);
      setToggleCompleteTaskError(null);
      await updateTaskCompleted(task.id, !task.completed);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
      setToggleCompleteLoading(false);
    } catch (toggleError) {
      setToggleCompleteTaskError(
        toggleError instanceof Error
          ? toggleError.message
          : 'An error occurred',
      );
      setToggleCompleteLoading(false);
    }
  };

  const deleteTask = async () => {
    if (!task) return;
    try {
      setDeletingTask(true);
      setDeletingTaskError(null);
      await deleteTaskRequest(task.id);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
      setDeletingTask(false);
    } catch (deleteError) {
      setDeletingTaskError(
        deleteError instanceof Error
          ? deleteError.message
          : 'An error occurred',
      );
      setDeletingTask(false);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error instanceof Error ? error.message : 'Error'}</div>;
  }

  if (!task) {
    return <div>Task not found</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <TaskDetailFields
        task={task}
        updateTask={updateTask}
        updatingTask={updatingTask}
        updatingTaskError={updatingTaskError}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="danger"
          type="button"
          onClick={() => void deleteTask()}
          disabled={deletingTask}
        >
          {deletingTask ? 'Deleting...' : 'Delete'}
        </Button>
        <Button
          variant="tertiary"
          type="button"
          onClick={() => void toggleComplete()}
          disabled={toggleCompleteLoading}
        >
          {toggleCompleteLoading
            ? 'Loading...'
            : task.completed
              ? 'Mark incomplete'
              : 'Mark complete'}
        </Button>
      </div>
      {deletingTaskError && (
        <p className="text-sm text-danger">Error: {deletingTaskError}</p>
      )}
      {toggleCompleteTaskError && (
        <p className="text-sm text-danger">Error: {toggleCompleteTaskError}</p>
      )}
      <Button
        variant="primary"
        type="button"
        onClick={() => {
          void breakIntoSubtasks();
        }}
        disabled={breakingTask}
      >
        {breakingTask ? 'Breaking...' : 'Break into subtasks'}
      </Button>
      <ul
        className={
          task.subtasks.length > 0
            ? 'card flex flex-col divide-y divide-line px-4'
            : undefined
        }
      >
        {task.subtasks.map((subtask) => (
          <li key={subtask.id} className="py-3">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                className="accent-accent size-4"
                type="checkbox"
                checked={subtask.completed}
                onChange={(event) =>
                  toggleSubtask(subtask.id, event.target.checked)
                }
              />
              {subtask.name}
            </label>
          </li>
        ))}
      </ul>
      {subtaskError && (
        <div className="text-sm text-danger">Error: {subtaskError}</div>
      )}
    </div>
  );
}
