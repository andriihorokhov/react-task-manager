'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { CreateTaskInput, TaskStatus } from '../types';
import { useTasks } from '../hooks/useTasks';
import Button from './Button';
import FilterButtons from './FilterButtons';
import Header from './Header';
import Modal from './Modal';
import TaskForm from './TaskForm';
import TaskList from './TaskList';
import TaskSearch from './TaskSearch';

export default function TaskListSection({ projectId }: { projectId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isGlobalList = projectId === undefined;
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const urlStatus = searchParams.get('status') ?? 'all';
  const urlFilter: TaskStatus =
    urlStatus === 'active'
      ? 'active'
      : urlStatus === 'completed'
        ? 'completed'
        : 'all';
  const urlSearch = searchParams.get('search') ?? '';

  const [localFilter, setLocalFilter] = useState<TaskStatus>('all');
  const [localSearch, setLocalSearch] = useState('');

  const filter = isGlobalList ? urlFilter : localFilter;
  const search = isGlobalList ? urlSearch : localSearch;

  const {
    tasks,
    total,
    hasMore,
    loadingMore,
    loadMore,
    loading,
    error,
    createTask,
    creatingTask,
    creatingTaskError,
    deleteTask,
    toggleComplete,
    editTask,
    deletingTask,
    deletingTaskError,
    editingTask,
    editingId,
    editingTaskError,
    toggleCompleteLoading,
    toggleCompleteTaskError,
    toggleCompleteId,
    deletingId,
  } = useTasks(filter, search, projectId);

  function setFilter(next: TaskStatus) {
    if (isGlobalList) {
      const params = new URLSearchParams(searchParams);
      params.set('status', next);
      router.push(`/tasks?${params.toString()}`);
      return;
    }
    setLocalFilter(next);
  }

  function setSearch(next: string) {
    if (isGlobalList) {
      const params = new URLSearchParams(searchParams);
      if (next.trim()) {
        params.set('search', next);
      } else {
        params.delete('search');
      }
      const query = params.toString();
      router.replace(query ? `/tasks?${query}` : '/tasks');
      return;
    }
    setLocalSearch(next);
  }

  const handleCreate = projectId
    ? createTask
    : async (_input: CreateTaskInput) => false;
  const countLabel = hasMore ? `${tasks.length} of ${total}` : String(total);

  return (
    <>
      {isGlobalList ? <Header /> : null}
      {projectId ? (
        <>
          <Button
            variant="primary"
            type="button"
            className="self-start"
            onClick={() => setIsCreateOpen(true)}
          >
            New task
          </Button>
          <Modal
            open={isCreateOpen}
            onClose={() => setIsCreateOpen(false)}
            title="New task"
          >
            <TaskForm
              createTask={handleCreate}
              creatingTask={creatingTask}
              creatingTaskError={creatingTaskError}
              onCreated={() => setIsCreateOpen(false)}
            />
          </Modal>
        </>
      ) : (
        <p className="text-sm text-muted">
          Create tasks inside a project from the Projects page.
        </p>
      )}
      <TaskSearch search={search} setSearch={setSearch} />
      <FilterButtons
        filters={['all', 'active', 'completed']}
        filter={filter}
        setFilter={setFilter}
      />
      <TaskList
        tasks={tasks}
        loading={loading}
        error={error}
        deleteTask={deleteTask}
        toggleComplete={toggleComplete}
        editTask={editTask}
        filter={filter}
        search={search}
        deletingTask={deletingTask}
        deletingTaskError={deletingTaskError}
        deletingId={deletingId}
        editingTask={editingTask}
        editingTaskError={editingTaskError}
        editingId={editingId}
        toggleCompleteLoading={toggleCompleteLoading}
        toggleCompleteTaskError={toggleCompleteTaskError}
        toggleCompleteId={toggleCompleteId}
        emptyHint={
          projectId ? undefined : 'Pick a project and add a task there.'
        }
        showProject={isGlobalList}
        count={loading ? undefined : countLabel}
      />
      {hasMore ? (
        <Button
          variant="secondary"
          type="button"
          className="self-center"
          disabled={loadingMore}
          onClick={() => void loadMore()}
        >
          {loadingMore ? 'Loading...' : 'Load more'}
        </Button>
      ) : null}
    </>
  );
}
