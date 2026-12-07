import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from '../api/projects';
import { createProjectTaskRequest } from '../api/tasks';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function useProjects() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      return getProjects();
    },
  });

  return { data, isLoading, error };
}

export function useProject(id: string) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['projects', id],
    queryFn: async () => {
      return getProject(id);
    },
  });
  return { data, isLoading, error };
}
export function useCreateProjectTask(id: string) {
  const queryClient = useQueryClient();
  const [creatingTask, setCreatingTask] = useState(false);
  const [creatingTaskError, setCreatingTaskError] = useState<string | null>(
    null,
  );
  const createProjectTaskMutation = useMutation({
    mutationFn: async (title: string) => {
      return createProjectTaskRequest(title, id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
    },
  });

  const createProjectTask = async (title: string): Promise<boolean> => {
    if (title.trim() === '') return false;
    setCreatingTask(true);
    setCreatingTaskError(null);
    try {
      await createProjectTaskMutation.mutateAsync(title);
      setCreatingTask(false);
      return true;
    } catch (error) {
      setCreatingTaskError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setCreatingTask(false);
      return false;
    }
  };

  return { createProjectTask, creatingTask, creatingTaskError };
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  const [creatingProject, setCreatingProject] = useState(false);
  const [creatingProjectError, setCreatingProjectError] = useState<
    string | null
  >(null);
  const createProjectMutation = useMutation({
    mutationFn: async ({
      name,
      description,
    }: {
      name: string;
      description: string;
    }) => {
      return createProject(name, description);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const create = async (
    name: string,
    description: string,
  ): Promise<boolean> => {
    if (name.trim() === '') return false;
    setCreatingProject(true);
    setCreatingProjectError(null);
    try {
      await createProjectMutation.mutateAsync({
        name: name.trim(),
        description: description.trim(),
      });
      setCreatingProject(false);
      return true;
    } catch (error) {
      setCreatingProjectError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setCreatingProject(false);
      return false;
    }
  };

  return { createProject: create, creatingProject, creatingProjectError };
}

export function useUpdateProject(id: string) {
  const queryClient = useQueryClient();
  const [updatingProject, setUpdatingProject] = useState(false);
  const [updatingProjectError, setUpdatingProjectError] = useState<
    string | null
  >(null);
  const updateProjectMutation = useMutation({
    mutationFn: async ({
      name,
      description,
    }: {
      name: string;
      description: string;
    }) => {
      return updateProject(id, name, description);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
    },
  });

  const update = async (
    name: string,
    description: string,
  ): Promise<boolean> => {
    if (name.trim() === '') return false;
    setUpdatingProject(true);
    setUpdatingProjectError(null);
    try {
      await updateProjectMutation.mutateAsync({
        name: name.trim(),
        description: description.trim(),
      });
      setUpdatingProject(false);
      return true;
    } catch (error) {
      setUpdatingProjectError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setUpdatingProject(false);
      return false;
    }
  };

  return { updateProject: update, updatingProject, updatingProjectError };
}

export function useDeleteProject(id: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [deletingProject, setDeletingProject] = useState(false);
  const [deletingProjectError, setDeletingProjectError] = useState<
    string | null
  >(null);
  const deleteProjectMutation = useMutation({
    mutationFn: async () => {
      return deleteProject(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      router.push('/projects');
    },
  });

  const remove = async (): Promise<boolean> => {
    setDeletingProject(true);
    setDeletingProjectError(null);
    try {
      await deleteProjectMutation.mutateAsync();
      setDeletingProject(false);
      return true;
    } catch (error) {
      setDeletingProjectError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setDeletingProject(false);
      return false;
    }
  };

  return { deleteProject: remove, deletingProject, deletingProjectError };
}
