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
      <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
        <input
          className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
          type="text"
          name="title"
          placeholder="Add a new task"
          required
        />
        <textarea
          className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
          name="description"
          placeholder="Description"
          rows={2}
        />
        <select
          className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
          name="priority"
          defaultValue="medium"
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
          name="deadline"
        />
        <Button
          children={creatingTask ? 'Creating...' : 'Add'}
          type="submit"
          disabled={creatingTask}
          variant="primary"
        />
      </form>
      {creatingTaskError && (
        <div className="text-sm text-red-700">
          <p>Error: {creatingTaskError}</p>
        </div>
      )}
    </>
  );
}
