'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import TaskItem from './TaskItem';
import {
  createSubtasksRequest,
  pollJob,
  deleteTaskRequest,
  getTask,
  updateSubtaskCompleted,
  updateTaskCompleted,
  updateTaskTitle,
} from '../api/tasks';
import Button from './Button';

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

  const [editingTask, setEditingTask] = useState(false);
  const [editingTaskError, setEditingTaskError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toggleCompleteLoading, setToggleCompleteLoading] = useState(false);
  const [toggleCompleteTaskError, setToggleCompleteTaskError] = useState<
    string | null
  >(null);
  const [toggleCompleteId, setToggleCompleteId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);
  const [deletingTaskError, setDeletingTaskError] = useState<string | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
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

  const editTask = async (taskId: string, title: string) => {
    if (title.trim() === '') return false;
    try {
      setEditingTask(true);
      setEditingTaskError(null);
      setEditingId(taskId);
      await updateTaskTitle(taskId, title);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
      setEditingTask(false);
      setEditingId(null);
      return true;
    } catch (editError) {
      setEditingTaskError(
        editError instanceof Error ? editError.message : 'An error occurred',
      );
      setEditingTask(false);
      return false;
    }
  };

  const toggleComplete = async (taskId: string) => {
    if (!task) return;
    try {
      setToggleCompleteLoading(true);
      setToggleCompleteTaskError(null);
      setToggleCompleteId(taskId);
      await updateTaskCompleted(taskId, !task.completed);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
      setToggleCompleteLoading(false);
      setToggleCompleteId(null);
    } catch (toggleError) {
      setToggleCompleteTaskError(
        toggleError instanceof Error
          ? toggleError.message
          : 'An error occurred',
      );
      setToggleCompleteLoading(false);
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      setDeletingTask(true);
      setDeletingTaskError(null);
      setDeletingId(taskId);
      await deleteTaskRequest(taskId);
      await queryClient.invalidateQueries({ queryKey: ['task', id] });
      setDeletingTask(false);
      setDeletingId(null);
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
    <div>
      <TaskItem
        task={{
          id: task.id,
          name: task.name,
          completed: task.completed,
          deadline: task.deadline,
        }}
        deleteTask={deleteTask}
        toggleComplete={toggleComplete}
        editTask={editTask}
        deletingTask={deletingTask}
        deletingTaskError={deletingTaskError}
        deletingId={deletingId}
        editingTask={editingTask}
        editingTaskError={editingTaskError}
        editingId={editingId}
        toggleCompleteLoading={toggleCompleteLoading}
        toggleCompleteTaskError={toggleCompleteTaskError}
        toggleCompleteId={toggleCompleteId}
      />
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
      <ul>
        {task.subtasks.map((subtask) => (
          <li key={subtask.id}>
            <label>
              <input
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
      {subtaskError && <div>Error: {subtaskError}</div>}
    </div>
  );
}
