'use client';
import { useParams } from 'next/navigation';
import {
  useCreateProjectTask,
  useDeleteProject,
  useProject,
  useUpdateProject,
} from '../hooks/useProjects';
import TaskForm from './TaskForm';
import ProjectItem from './ProjectItem';
export default function ProjectDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data, isLoading, error } = useProject(id);
  const { createProjectTask, creatingTask, creatingTaskError } =
    useCreateProjectTask(id);
  const { updateProject, updatingProject, updatingProjectError } =
    useUpdateProject(id);
  const { deleteProject, deletingProject, deletingProjectError } =
    useDeleteProject(id);
  if (isLoading) {
    return <div>Loading...</div>;
  }
  if (error || !data) {
    return <div>Error: {error?.message || 'Project not found'}</div>;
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
      <TaskForm
        createTask={createProjectTask}
        creatingTask={creatingTask}
        creatingTaskError={creatingTaskError}
      />
    </>
  );
}
