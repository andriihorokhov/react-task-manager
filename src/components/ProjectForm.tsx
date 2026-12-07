import Button from './Button';

export default function ProjectForm({
  createProject,
  creatingProject,
  creatingProjectError,
}: {
  createProject: (name: string, description: string) => Promise<boolean>;
  creatingProject: boolean;
  creatingProjectError: string | null;
}) {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = formData.get('name');
    const description = formData.get('description');
    if (typeof name !== 'string' || typeof description !== 'string') return;
    const success = await createProject(name, description);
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
          name="name"
          placeholder="Project name"
          required
        />
        <textarea
          className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
          name="description"
          placeholder="Description"
          rows={3}
        />
        <Button
          children={creatingProject ? 'Creating...' : 'Create project'}
          type="submit"
          disabled={creatingProject}
          variant="primary"
        />
      </form>
      {creatingProjectError && (
        <div className="text-sm text-red-700">
          <p>Error: {creatingProjectError}</p>
        </div>
      )}
    </>
  );
}
