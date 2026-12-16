import type { Task } from '../types';
import TaskItemEdit from './TaskItemEdit';
import Button from './Button';
import { motion } from 'framer-motion';
import { usePageMotion } from '../lib/pageMotion';

type TaskRow = Pick<
  Task,
  | 'id'
  | 'name'
  | 'completed'
  | 'deadline'
  | 'priority'
  | 'projectId'
  | 'projectName'
>;
function TaskItem({
  task,
  showProject,
  deleteTask,
  toggleComplete,
  editTask,
  deletingTask,
  deletingTaskError,
  deletingId,
  editingTask,
  editingTaskError,
  editingId,
  toggleCompleteLoading,
  toggleCompleteTaskError,
  toggleCompleteId,
  rowRef,
  hidden = false, // default to false if not provided
}: {
  task: TaskRow;
  showProject?: boolean;
  deleteTask: (id: string) => void;
  toggleComplete: (id: string) => void;
  editTask: (id: string, title: string) => Promise<boolean>;
  deletingTask: boolean;
  deletingTaskError: string | null;
  deletingId: string | null;
  editingTask: boolean;
  editingTaskError: string | null;
  editingId: string | null;
  toggleCompleteLoading: boolean;
  toggleCompleteTaskError: string | null;
  toggleCompleteId: string | null;
  rowRef?: (node: HTMLLIElement | null) => void;
  hidden?: boolean;
}) {
  const { listItem } = usePageMotion();

  return (
    <motion.li
      ref={rowRef}
      tabIndex={-1}
      layout={listItem.layout}
      variants={{
        hidden: listItem.hidden,
        visible: listItem.visible,
      }}
      exit={listItem.exit}
      transition={listItem.transition}
      className="flex flex-col gap-2 border-b border-line py-3 last:border-b-0"
      style={{
        display: hidden ? 'none' : undefined,
      }}
    >
      <TaskItemEdit
        task={task}
        showProject={showProject}
        editTask={editTask}
        editingTask={editingTask}
        editingId={editingId}
        actions={
          <>
            <Button
              children={
                deletingTask && deletingId === task.id
                  ? 'Deleting...'
                  : 'Delete'
              }
              variant="danger"
              type="button"
              onClick={() => deleteTask(task.id)}
              disabled={deletingTask && deletingId === task.id}
            ></Button>

            <Button
              children={
                toggleCompleteLoading && toggleCompleteId === task.id
                  ? 'Loading...'
                  : task.completed
                    ? 'Incomplete'
                    : 'Complete'
              }
              variant="tertiary"
              type="button"
              onClick={() => toggleComplete(task.id)}
              disabled={toggleCompleteLoading && toggleCompleteId === task.id}
            ></Button>
          </>
        }
      />
      {deletingTaskError && deletingId === task.id && (
        <div className="text-sm text-danger" role="alert">
          <p>{deletingTaskError}</p>
        </div>
      )}
      {editingTaskError && editingId === task.id && (
        <div className="text-sm text-danger" role="alert">
          <p>{editingTaskError}</p>
        </div>
      )}
      {toggleCompleteTaskError && toggleCompleteId === task.id && (
        <div className="text-sm text-danger" role="alert">
          <p>{toggleCompleteTaskError}</p>
        </div>
      )}
    </motion.li>
  );
}

export default TaskItem;
