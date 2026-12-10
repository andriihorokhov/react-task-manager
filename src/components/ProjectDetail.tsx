'use client';
import { useParams } from 'next/navigation';
import {
  useDeleteProject,
  useProject,
  useUpdateProject,
} from '../hooks/useProjects';
import ProjectItem from './ProjectItem';
import TaskListSection from './TaskListSection';
export default function ProjectDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data, isLoading, error } = useProject(id);
  const { updateProject, updatingProject, updatingProjectError } =
    useUpdateProject(id);
  const { deleteProject, deletingProject, deletingProjectError } =
    useDeleteProject(id);
  if (isLoading) {
    return <div>Loading...</div>;
  }
  if (error || !data) {
    return <div role="alert">{error?.message || 'Project not found'}</div>;
  }
  return (
    <>
      <ProjectItem
        project={data}
        updateProject={updateProject}
        updatingProject={updatingProject}
        updatingProjectError={updatingProjectError}
        deleteProject={deleteProject}
        deletingProject={deletingProject}
        deletingProjectError={deletingProjectError}
      />
      <TaskListSection projectId={id} />
    </>
  );
}
