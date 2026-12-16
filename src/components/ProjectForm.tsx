import Button from './Button';

export default function ProjectForm({
  createProject,
  creatingProject,
  creatingProjectError,
  onCreated,
}: {
  createProject: (name: string, description: string) => Promise<boolean>;
  creatingProject: boolean;
  creatingProjectError: string | null;
  onCreated?: () => void;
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
      onCreated?.();
    }
  };

  return (
    <>
      <form className="card flex flex-col gap-3 p-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Name
          <input
            className="field"
            type="text"
            name="name"
            placeholder="Project name"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Description
          <textarea
            className="field"
            name="description"
            placeholder="Description"
            rows={3}
          />
        </label>
        <Button
          children={creatingProject ? 'Creating...' : 'Create project'}
          type="submit"
          disabled={creatingProject}
          variant="primary"
        />
      </form>
      {creatingProjectError && (
        <div className="text-sm text-danger" role="alert">
          <p>{creatingProjectError}</p>
        </div>
      )}
    </>
  );
}
