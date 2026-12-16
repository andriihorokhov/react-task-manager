import { useState } from 'react';
import Link from 'next/link';
import { Task } from '../types';
import Button from './Button';
import { motion } from 'framer-motion';
import { usePageMotion } from '../lib/pageMotion';
import { DeadlineBadge, PriorityBadge, ProjectBadge } from './TaskRowMeta';

type TaskRow = Pick<
  Task,
  | 'id'
  | 'name'
  | 'completed'
  | 'priority'
  | 'deadline'
  | 'projectId'
  | 'projectName'
>;

export default function TaskItemEdit({
  task,
  showProject,
  editTask,
  editingTask,
  editingId,
  actions,
}: {
  task: TaskRow;
  showProject?: boolean;
  editTask: (id: string, title: string) => Promise<boolean>;
  editingTask: boolean;
  editingId: string | null;
  actions?: React.ReactNode;
}) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedTitle, setEditedTitle] = useState(task.name);
  const { strike } = usePageMotion();
  const priority = task.priority ?? 'medium';

  return (
    <>
      {isEditMode ? (
        <label className="flex flex-col gap-1 text-sm text-muted">
          Name
          <input
            className="field"
            type="text"
            value={editedTitle}
            onChange={(e) => setEditedTitle(e.target.value)}
          />
        </label>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <Link
            href={`/tasks/${task.id}`}
            className={`relative font-medium hover:text-accent-text ${
              task.completed ? 'text-faint' : 'text-fg'
            }`}
          >
            {task.name}
            <motion.span
              initial={strike.initial}
              animate={{ opacity: 1, scaleX: task.completed ? 1 : 0 }}
              transition={strike.transition}
              className="absolute top-1/2 left-0 h-0.5 w-full origin-left bg-faint"
              aria-hidden
            />
          </Link>
          <div className="flex shrink-0 flex-wrap gap-1.5">
            {showProject && task.projectId && task.projectName ? (
              <ProjectBadge
                projectId={task.projectId}
                name={task.projectName}
              />
            ) : null}
            <PriorityBadge priority={priority} />
            {task.deadline ? <DeadlineBadge deadline={task.deadline} /> : null}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="tertiary"
          type="button"
          onClick={() => {
            if (isEditMode) {
              setEditedTitle(task.name);
            }
            setIsEditMode(!isEditMode);
          }}
        >
          {isEditMode ? 'Cancel' : 'Edit'}
        </Button>
        {isEditMode && (
          <Button
            variant="primary"
            type="button"
            onClick={async () => {
              if (editedTitle.trim()) {
                const success = await editTask(task.id, editedTitle.trim());
                if (success) {
                  setIsEditMode(false);
                }
              }
            }}
            disabled={editingTask && editingId === task.id}
          >
            {editingTask && editingId === task.id ? 'Saving...' : 'Save'}
          </Button>
        )}
        {actions}
      </div>
    </>
  );
}
