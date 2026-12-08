'use client';
import { useEffect, useState } from 'react';
import type { Priority, TaskUpdateInput, TaskWithSubtasks } from '../types';
import Button from './Button';

const priorities: Priority[] = ['low', 'medium', 'high'];

export default function TaskDetailFields({
  task,
  updateTask,
  updatingTask,
  updatingTaskError,
}: {
  task: TaskWithSubtasks;
  updateTask: (input: TaskUpdateInput) => Promise<boolean>;
  updatingTask: boolean;
  updatingTaskError: string | null;
}) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedName, setEditedName] = useState(task.name);
  const [editedDescription, setEditedDescription] = useState(task.description);
  const [editedPriority, setEditedPriority] = useState<Priority>(task.priority);
  const [editedDeadline, setEditedDeadline] = useState(task.deadline ?? '');

  const resetFields = () => {
    setEditedName(task.name);
    setEditedDescription(task.description);
    setEditedPriority(task.priority);
    setEditedDeadline(task.deadline ?? '');
  };

  useEffect(() => {
    if (isEditMode) return;
    setEditedName(task.name);
    setEditedDescription(task.description);
    setEditedPriority(task.priority);
    setEditedDeadline(task.deadline ?? '');
  }, [task, isEditMode]);

  const save = async () => {
    if (!editedName.trim()) return;
    const deadline =
      editedDeadline.trim() === '' ? null : editedDeadline.trim();
    const success = await updateTask({
      title: editedName.trim(),
      description: editedDescription,
      priority: editedPriority,
      deadline,
    });
    if (success) {
      setIsEditMode(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {isEditMode ? (
        <>
          <input
            className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
            type="text"
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
          />
          <textarea
            className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
            value={editedDescription}
            onChange={(e) => setEditedDescription(e.target.value)}
            rows={3}
            placeholder="Description"
          />
          <select
            className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
            value={editedPriority}
            onChange={(e) => setEditedPriority(e.target.value as Priority)}
          >
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <input
            className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
            type="date"
            value={editedDeadline}
            onChange={(e) => setEditedDeadline(e.target.value)}
          />
          <Button
            variant="tertiary"
            type="button"
            onClick={() => setEditedDeadline('')}
          >
            Clear deadline
          </Button>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">{task.name}</h1>
          {task.description ? (
            <p className="text-stone-600">{task.description}</p>
          ) : null}
          <p className="text-sm text-stone-500 capitalize">
            Priority: {task.priority}
          </p>
          <p className="text-sm text-stone-500">
            Deadline: {task.deadline ?? 'None'}
          </p>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {isEditMode ? (
          <>
            <Button
              variant="tertiary"
              type="button"
              onClick={() => {
                resetFields();
                setIsEditMode(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="button"
              disabled={updatingTask}
              onClick={() => void save()}
            >
              {updatingTask ? 'Saving...' : 'Save'}
            </Button>
          </>
        ) : (
          <Button
            variant="tertiary"
            type="button"
            onClick={() => {
              resetFields();
              setIsEditMode(true);
            }}
          >
            Edit
          </Button>
        )}
      </div>
      {updatingTaskError && (
        <p className="text-sm text-red-700">Error: {updatingTaskError}</p>
      )}
    </div>
  );
}
