'use client';
import { useState } from 'react';
import type { Project } from '../types';
import Button from './Button';

type ProjectWithTasks = Pick<Project, 'id' | 'name' | 'description' | 'tasks'>;

export default function ProjectItem({
  project,
  updateProject,
  updatingProject,
  updatingProjectError,
  deleteProject,
  deletingProject,
  deletingProjectError,
}: {
  project: ProjectWithTasks;
  updateProject: (name: string, description: string) => Promise<boolean>;
  updatingProject: boolean;
  updatingProjectError: string | null;
  deleteProject: () => Promise<boolean>;
  deletingProject: boolean;
  deletingProjectError: string | null;
}) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [isDeleteConfirm, setIsDeleteConfirm] = useState(false);
  const [editedName, setEditedName] = useState(project.name);
  const [editedDescription, setEditedDescription] = useState(
    project.description,
  );

  const taskCount = project.tasks.length;

  return (
    <div className="flex flex-col gap-4">
      {isEditMode ? (
        <div className="flex flex-col gap-2">
          <input
            className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
            type="text"
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
          />
          <textarea
            className="min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition-colors duration-150 focus:border-stone-500"
            value={editedDescription}
            onChange={(e) => setEditedDescription(e.target.value)}
            rows={3}
          />
        </div>
      ) : (
        <>
          <h2 className="text-2xl font-bold">{project.name}</h2>
          {project.description ? (
            <p className="text-stone-600">{project.description}</p>
          ) : null}
        </>
      )}

      <div className="flex flex-wrap gap-2">
        {isEditMode ? (
          <>
            <Button
              variant="tertiary"
              type="button"
              onClick={() => {
                setEditedName(project.name);
                setEditedDescription(project.description);
                setIsEditMode(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="button"
              disabled={updatingProject}
              onClick={async () => {
                if (!editedName.trim()) return;
                const success = await updateProject(
                  editedName,
                  editedDescription,
                );
                if (success) {
                  setIsEditMode(false);
                }
              }}
            >
              {updatingProject ? 'Saving...' : 'Save'}
            </Button>
          </>
        ) : (
          <Button
            variant="tertiary"
            type="button"
            onClick={() => setIsEditMode(true)}
            disabled={isDeleteConfirm}
          >
            Edit
          </Button>
        )}

        {!isEditMode &&
          (isDeleteConfirm ? (
            <>
              <p className="w-full text-sm text-stone-600">
                Delete this project and its {taskCount}{' '}
                {taskCount === 1 ? 'task' : 'tasks'}?
              </p>
              <Button
                variant="tertiary"
                type="button"
                onClick={() => setIsDeleteConfirm(false)}
                disabled={deletingProject}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                type="button"
                disabled={deletingProject}
                onClick={() => void deleteProject()}
              >
                {deletingProject ? 'Deleting...' : 'Delete project'}
              </Button>
            </>
          ) : (
            <Button
              variant="danger"
              type="button"
              onClick={() => setIsDeleteConfirm(true)}
            >
              Delete
            </Button>
          ))}
      </div>

      {updatingProjectError && (
        <p className="text-sm text-red-700">Error: {updatingProjectError}</p>
      )}
      {deletingProjectError && (
        <p className="text-sm text-red-700">Error: {deletingProjectError}</p>
      )}

      <h3 className="text-lg font-semibold">Tasks</h3>
      <ul className="flex flex-col gap-1">
        {project.tasks.map((task) => (
          <li key={task.id}>{task.name}</li>
        ))}
      </ul>
    </div>
  );
}
