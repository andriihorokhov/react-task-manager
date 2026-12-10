'use client';
import { useCreateProject, useProjects } from '../hooks/useProjects';
import Link from 'next/link';
import ProjectForm from './ProjectForm';

export default function ProjectsList() {
  const { data, isLoading, error } = useProjects();
  const { createProject, creatingProject, creatingProjectError } =
    useCreateProject();
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div role="alert">{error.message}</div>;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
      <ProjectForm
        createProject={createProject}
        creatingProject={creatingProject}
        creatingProjectError={creatingProjectError}
      />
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
