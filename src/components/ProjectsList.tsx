'use client';
import { useState } from 'react';
import { useCreateProject, useProjects } from '../hooks/useProjects';
import Link from 'next/link';
import Button from './Button';
import Modal from './Modal';
import ProjectForm from './ProjectForm';

export default function ProjectsList() {
  const { data, isLoading, error } = useProjects();
  const { createProject, creatingProject, creatingProjectError } =
    useCreateProject();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div role="alert">{error.message}</div>;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <Button
          variant="primary"
          type="button"
          onClick={() => setIsCreateOpen(true)}
        >
          New project
        </Button>
      </div>
      <Modal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New project"
      >
        <ProjectForm
          createProject={createProject}
          creatingProject={creatingProject}
          creatingProjectError={creatingProjectError}
          onCreated={() => setIsCreateOpen(false)}
        />
      </Modal>
      <ul className="flex flex-col gap-2">
        {data?.map((project) => (
          <li key={project.id}>
            <Link
              href={`/projects/${project.id}`}
              className="card block px-4 py-3 font-medium transition-colors duration-150 hover:border-line-strong hover:bg-raised"
            >
              {project.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
