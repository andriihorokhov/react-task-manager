import type { Task, TaskStatus } from '../types';
import ConfirmDialog from './ConfirmDialog';
import TaskItem from './TaskItem';
import { AnimatePresence, motion } from 'framer-motion';
import { usePageMotion } from '../lib/pageMotion';
import { useEffect, useRef, useState } from 'react';

function TaskList({
  tasks,
  deleteTask,
  toggleComplete,
  editTask,
  filter,
  search,
  loading,
  error,
  deletingTask,
  deletingTaskError,
  deletingId,
  editingTask,
  editingTaskError,
  editingId,
  toggleCompleteLoading,
  toggleCompleteTaskError,
  toggleCompleteId,
  emptyHint,
  showProject,
  count,
}: {
  tasks: Task[];
  deleteTask: (id: string) => void | Promise<boolean | void>;
  toggleComplete: (id: string) => void;
  editTask: (id: string, title: string) => Promise<boolean>;
  filter: TaskStatus;
  search: string;
  loading: boolean;
  error: string | null;
  deletingTask: boolean;
  deletingTaskError: string | null;
  deletingId: string | null;
  editingTask: boolean;
  editingTaskError: string | null;
  editingId: string | null;
  toggleCompleteLoading: boolean;
  toggleCompleteTaskError: string | null;
  toggleCompleteId: string | null;
  emptyHint?: string;
  showProject?: boolean;
  count?: string;
}) {
  const { disabled } = usePageMotion();
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const emptyRef = useRef<HTMLDivElement>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const confirmTask = tasks.find((task) => task.id === confirmId);

  const confirmDelete = () => {
    if (!confirmId) return;
    setConfirmId(null);
    void handleDelete(confirmId);
  };

  const handleDelete = async (id: string) => {
    const index = tasks.findIndex((task) => task.id === id);
    const remaining = tasks.filter((task) => task.id !== id);
    const nextId = remaining[index]?.id ?? remaining[index - 1]?.id ?? 'empty';
    const deleted = await deleteTask(id);
    if (deleted === false) return;
    setFocusId(nextId);
  };

  useEffect(() => {
    if (!focusId) return;
    if (focusId === 'empty') {
      if (tasks.length > 0 || !emptyRef.current) return;
      emptyRef.current.focus({ focusVisible: true } as FocusOptions);
      setFocusId(null);
      return;
    }
    const row = rowRefs.current.get(focusId);
    if (!tasks.some((task) => task.id === focusId) || !row) return;
    row.focus({ focusVisible: true } as FocusOptions);
    setFocusId(null);
  }, [focusId, tasks]);

  if (loading) {
    return (
      <div className="text-sm text-muted">
        <p>Loading...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div
        className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger"
        role="alert"
      >
        <p>{error}</p>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-baseline gap-2 text-xs font-medium tracking-wider text-faint uppercase">
        Tasks
        {count ? (
          <span className="text-xs font-normal normal-case tracking-normal text-muted">
            {count}
          </span>
        ) : null}
      </h2>
      {tasks.length === 0 ? (
        <div
          ref={emptyRef}
          tabIndex={-1}
          className="card px-4 py-6 text-sm text-muted"
        >
          <p>
            {filter !== 'all' || search.trim() !== ''
              ? 'No tasks found.'
              : (emptyHint ?? 'No tasks found. Add a new task to get started.')}
          </p>
        </div>
      ) : (
        <motion.ul
          className="card px-4"
          variants={{
            visible: {
              transition: disabled ? undefined : { staggerChildren: 0.03 },
            },
          }}
          initial="hidden"
          animate="visible"
        >
          <AnimatePresence mode={disabled ? 'sync' : 'popLayout'}>
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                showProject={showProject}
                deleteTask={setConfirmId}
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
                rowRef={(node) => {
                  if (node) {
                    rowRefs.current.set(task.id, node);
                    return;
                  }
                  rowRefs.current.delete(task.id);
                }}
              />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
      <ConfirmDialog
        open={confirmTask !== undefined}
        title="Delete task"
        message={`Delete "${confirmTask?.name ?? ''}"? This cannot be undone.`}
        confirmLabel="Delete task"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmId(null)}
      />
    </section>
  );
}

export default TaskList;
