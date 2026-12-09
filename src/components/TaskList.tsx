import type { Task, TaskStatus } from '../types';
import TaskItem from './TaskItem';
import { AnimatePresence, motion } from 'framer-motion';
import { usePageMotion } from '../lib/pageMotion';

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
}: {
  tasks: Task[];
  deleteTask: (id: string) => void;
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
}) {
  const { disabled } = usePageMotion();

  if (loading) {
    return (
      <div className="text-sm text-muted">
        <p>Loading...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">
        <p>Error: {error}</p>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-medium tracking-wider text-faint uppercase">
        Tasks
      </h2>
      {tasks.length === 0 ? (
        <div className="card px-4 py-6 text-sm text-muted">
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
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  );
}

export default TaskList;
