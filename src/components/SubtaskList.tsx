import { useState } from 'react';
import {
  createSubtaskRequest,
  deleteSubtaskRequest,
  updateSubtaskCompleted,
} from '../api/tasks';
import type { Subtask } from '../types';
import Button from './Button';

export default function SubtaskList({
  taskId,
  subtasks,
  onChange,
}: {
  taskId: string;
  subtasks: Subtask[];
  onChange: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addSubtask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;
    try {
      setAdding(true);
      setError(null);
      await createSubtaskRequest(taskId, nextName);
      setName('');
      await onChange();
    } catch (addError) {
      setError(
        addError instanceof Error ? addError.message : 'An error occurred',
      );
    } finally {
      setAdding(false);
    }
  };

  const removeSubtask = async (subtaskId: string) => {
    try {
      setDeletingId(subtaskId);
      setError(null);
      await deleteSubtaskRequest(taskId, subtaskId);
      await onChange();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : 'An error occurred',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const toggleSubtask = async (subtaskId: string, completed: boolean) => {
    try {
      setError(null);
      await updateSubtaskCompleted(taskId, subtaskId, completed);
      await onChange();
    } catch (toggleError) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : 'An error occurred',
      );
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => void addSubtask(event)}
      >
        <label className="flex flex-col gap-1 text-sm text-muted">
          Subtask
          <input
            className="field"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <Button variant="secondary" type="submit" disabled={adding}>
          {adding ? 'Adding...' : 'Add subtask'}
        </Button>
      </form>
      <ul
        className={
          subtasks.length > 0
            ? 'card flex flex-col divide-y divide-line px-4'
            : undefined
        }
      >
        {subtasks.map((subtask) => (
          <li key={subtask.id} className="flex items-center gap-3 py-3">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input
                className="accent-accent size-4"
                type="checkbox"
                checked={subtask.completed}
                onChange={(event) =>
                  void toggleSubtask(subtask.id, event.target.checked)
                }
              />
              {subtask.name}
            </label>
            <Button
              variant="danger"
              type="button"
              disabled={deletingId === subtask.id}
              onClick={() => void removeSubtask(subtask.id)}
            >
              {deletingId === subtask.id ? 'Deleting...' : 'Delete'}
            </Button>
          </li>
        ))}
      </ul>
      {error && (
        <div className="text-sm text-danger" role="alert">
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
