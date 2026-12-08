import type { CreateTaskInput, Priority } from '../types';
import Button from './Button';

const priorities: Priority[] = ['low', 'medium', 'high'];

export default function TaskForm({
  createTask,
  creatingTask,
  creatingTaskError,
}: {
  createTask: (input: CreateTaskInput) => Promise<boolean>;
  creatingTask: boolean;
  creatingTaskError: string | null;
}) {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const title = formData.get('title');
    const description = formData.get('description');
    const priority = formData.get('priority');
    const deadline = formData.get('deadline');
    if (typeof title !== 'string') return;
    const input: CreateTaskInput = { title };
    if (typeof description === 'string' && description.trim() !== '') {
      input.description = description.trim();
    }
    if (
      typeof priority === 'string' &&
      (priority === 'low' || priority === 'medium' || priority === 'high')
    ) {
      input.priority = priority;
    }
    if (typeof deadline === 'string' && deadline.trim() !== '') {
      input.deadline = deadline;
    }
    const success = await createTask(input);
    if (success) {
      form.reset();
    }
  };
  return (
    <>
      <form className="card flex flex-col gap-3 p-4" onSubmit={handleSubmit}>
        <input
          className="field"
          type="text"
          name="title"
          placeholder="Add a new task"
          required
        />
        <textarea
          className="field"
          name="description"
          placeholder="Description"
          rows={2}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select className="field" name="priority" defaultValue="medium">
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <input className="field" type="date" name="deadline" />
        </div>
        <Button
          children={creatingTask ? 'Creating...' : 'Add'}
          type="submit"
          disabled={creatingTask}
          variant="primary"
        />
      </form>
      {creatingTaskError && (
        <div className="text-sm text-danger">
          <p>Error: {creatingTaskError}</p>
        </div>
      )}
    </>
  );
}
