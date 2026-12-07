'use client';
import { useCreateProject, useProjects } from '../hooks/useProjects';
import Link from 'next/link';
import ProjectForm from './ProjectForm';

export default function ProjectsList() {
  const { data, isLoading, error } = useProjects();
  const { createProject, creatingProject, creatingProjectError } =
    useCreateProject();
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Projects</h1>
      <ProjectForm
        createProject={createProject}
        creatingProject={creatingProject}
        creatingProjectError={creatingProjectError}
      />
      <ul className="flex flex-col gap-2">
        {data?.map((project) => (
          <li key={project.id} className="text-lg">
            <Link href={`/projects/${project.id}`}>{project.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
