import { useState } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  getTasks,
  createProjectTaskRequest,
  updateTaskTitle,
  updateTaskCompleted,
  deleteTaskRequest,
} from '../api/tasks';
import type { CreateTaskInput } from '../types';

const taskListQueryKey = (
  filter: string,
  search: string | undefined,
  projectId: string | undefined,
) => ['tasks', filter, search ?? '', projectId ?? ''] as const;

export function useTasks(
  filter: 'active' | 'completed' | 'all' = 'all',
  search?: string,
  projectId?: string,
) {
  const [creatingTask, setCreatingTask] = useState<boolean>(false);
  const [creatingTaskError, setCreatingTaskError] = useState<string | null>(
    null,
  );

  const [editingTask, setEditingTask] = useState<boolean>(false);
  const [editingTaskError, setEditingTaskError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [toggleCompleteLoading, setToggleCompleteTask] =
    useState<boolean>(false);
  const [toggleCompleteTaskError, setToggleCompleteTaskError] = useState<
    string | null
  >(null);
  const [toggleCompleteId, setToggleCompleteId] = useState<string | null>(null);

  const [deletingTask, setDeletingTask] = useState<boolean>(false);
  const [deletingTaskError, setDeletingTaskError] = useState<string | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const listKey = taskListQueryKey(filter, search, projectId);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: listKey,
    queryFn: ({ pageParam }) => getTasks(filter, search, projectId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
  const tasks = data?.pages.flatMap((page) => page.tasks) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  const queryClient = useQueryClient();

  const invalidateTaskLists = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    if (projectId) {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
    }
  };

  const createMutation = useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      if (!projectId) {
        throw new Error('Tasks are created inside a project');
      }
      return createProjectTaskRequest(input, projectId);
    },
    onSuccess: invalidateTaskLists,
  });

  const editMutation = useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) => {
      return updateTaskTitle(id, title);
    },
    onSuccess: invalidateTaskLists,
  });

  const toggleCompleteMutation = useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: string;
      completed: boolean;
    }) => {
      return updateTaskCompleted(id, completed);
    },
    onSuccess: invalidateTaskLists,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return deleteTaskRequest(id);
    },
    onSuccess: invalidateTaskLists,
  });

  const createTask = async (input: CreateTaskInput): Promise<boolean> => {
    if (!projectId) return false;
    if (input.title.trim() === '') return false;

    try {
      setCreatingTask(true);
      setCreatingTaskError(null);
      await createMutation.mutateAsync({
        ...input,
        title: input.title.trim(),
      });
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

  const editTask = async (id: string, title: string): Promise<boolean> => {
    if (title.trim() === '') return false;
    try {
      setEditingTask(true);
      setEditingTaskError(null);
      setEditingId(id);
      await editMutation.mutateAsync({ id, title });
      setEditingTask(false);
      setEditingId(null);
      return true;
    } catch (error) {
      setEditingTaskError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setEditingTask(false);
      return false;
    }
  };

  const toggleComplete = async (id: string) => {
    const completed = !tasks.find((task) => task.id === id)?.completed;
    try {
      setToggleCompleteTask(true);
      setToggleCompleteTaskError(null);
      setToggleCompleteId(id);
      await toggleCompleteMutation.mutateAsync({ id, completed });
      setToggleCompleteTask(false);
      setToggleCompleteId(null);
      return true;
    } catch (error) {
      setToggleCompleteTaskError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setToggleCompleteTask(false);
      return false;
    }
  };

  const deleteTask = async (id: string) => {
    try {
      setDeletingTask(true);
      setDeletingTaskError(null);
      setDeletingId(id);
      await deleteMutation.mutateAsync(id);
      setDeletingTask(false);
      setDeletingId(null);
      return true;
    } catch (error) {
      setDeletingTaskError(
        error instanceof Error ? error.message : 'An unknown error occurred',
      );
      setDeletingTask(false);
      return false;
    }
  };
  return {
    tasks,
    total,
    hasMore: hasNextPage,
    loadingMore: isFetchingNextPage,
    loadMore: () => fetchNextPage(),
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    creatingTask,
    creatingTaskError,
    createTask,
    editingTask,
    editingTaskError,
    editingId,
    editTask,
    toggleCompleteLoading,
    toggleCompleteTaskError,
    toggleCompleteId,
    toggleComplete,
    deletingTask,
    deletingTaskError,
    deletingId,
    deleteTask,
  };
}
