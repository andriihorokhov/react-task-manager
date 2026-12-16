'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import TaskDetailFields from './TaskDetailFields';
import SubtaskList from './SubtaskList';
import Link from 'next/link';
import {
  createSubtasksRequest,
  pollJob,
  deleteTaskRequest,
  getTask,
  updateTaskCompleted,
  updateTaskRequest,
} from '../api/tasks';
import Button from './Button';
import type { TaskUpdateInput } from '../types';

export default function TaskDetail() {
  const params = useParams();
  const router = useRouter();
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
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      router.push(`/projects/${task.projectId}`);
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
    return (
      <div role="alert">{error instanceof Error ? error.message : 'Error'}</div>
    );
  }

  if (!task) {
    return <div>Task not found</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={`/projects/${task.projectId}`}
        className="text-sm text-accent-text hover:underline"
      >
        {task.projectName}
      </Link>
      <TaskDetailFields
        task={task}
        updateTask={updateTask}
        updatingTask={updatingTask}
        updatingTaskError={updatingTaskError}
        actions={
          <>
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
          </>
        }
      />
      {deletingTaskError && (
        <div className="text-sm text-danger" role="alert">
          <p>{deletingTaskError}</p>
        </div>
      )}
      {toggleCompleteTaskError && (
        <div className="text-sm text-danger" role="alert">
          <p>{toggleCompleteTaskError}</p>
        </div>
      )}
      {task.subtasks.length === 0 && (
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
      )}
      <SubtaskList
        taskId={task.id}
        subtasks={task.subtasks}
        onChange={async () => {
          await queryClient.invalidateQueries({ queryKey: ['task', id] });
        }}
      />
      {subtaskError && (
        <div className="text-sm text-danger" role="alert">
          {subtaskError}
        </div>
      )}
    </div>
  );
}
