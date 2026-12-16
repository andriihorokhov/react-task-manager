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
  actions,
}: {
  task: TaskWithSubtasks;
  updateTask: (input: TaskUpdateInput) => Promise<boolean>;
  updatingTask: boolean;
  updatingTaskError: string | null;
  actions?: React.ReactNode;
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
          <label className="flex flex-col gap-1 text-sm text-muted">
            Name
            <input
              className="field"
              type="text"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            Description
            <textarea
              className="field"
              value={editedDescription}
              onChange={(e) => setEditedDescription(e.target.value)}
              rows={3}
              placeholder="Description"
            />
          </label>
          <div className="flex flex-col gap-1">
            <label
              className="text-sm text-muted"
              htmlFor="task-detail-priority"
            >
              Priority
            </label>
            <select
              id="task-detail-priority"
              className="field"
              value={editedPriority}
              onChange={(e) => setEditedPriority(e.target.value as Priority)}
            >
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
          <label className="flex flex-col gap-1 text-sm text-muted">
            Deadline
            <input
              className="field"
              type="date"
              value={editedDeadline}
              onChange={(e) => setEditedDeadline(e.target.value)}
            />
          </label>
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
          <h1 className="text-2xl font-semibold tracking-tight">{task.name}</h1>
          {task.description ? (
            <p className="text-muted">{task.description}</p>
          ) : null}
          <p className="text-sm text-muted capitalize">
            Priority: {task.priority}
          </p>
          <p className="text-sm text-muted">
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
        {actions}
      </div>
      {updatingTaskError && (
        <div className="text-sm text-danger" role="alert">
          <p>{updatingTaskError}</p>
        </div>
      )}
    </div>
  );
}
