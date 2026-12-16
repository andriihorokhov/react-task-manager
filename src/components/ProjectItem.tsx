'use client';
import { useState } from 'react';
import type { Project } from '../types';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';

type ProjectWithTasks = Pick<Project, 'id' | 'name' | 'description'>;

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

  return (
    <div className="flex flex-col gap-4">
      {isEditMode ? (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm text-muted">
            Name
            <input
              className="field"
              type="text"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            Description
            <textarea
              className="field"
              value={editedDescription}
              onChange={(e) => setEditedDescription(e.target.value)}
              rows={3}
            />
          </label>
        </div>
      ) : (
        <>
          <h2 className="text-2xl font-semibold tracking-tight">
            {project.name}
          </h2>
          {project.description ? (
            <p className="text-muted">{project.description}</p>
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
          >
            Edit
          </Button>
        )}

        {!isEditMode && (
          <Button
            variant="danger"
            type="button"
            onClick={() => setIsDeleteConfirm(true)}
          >
            Delete
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={isDeleteConfirm}
        title="Delete project"
        message={`Delete "${project.name}" and all of its tasks? This cannot be undone.`}
        confirmLabel="Delete project"
        pending={deletingProject}
        onConfirm={async () => {
          const deleted = await deleteProject();
          if (!deleted) {
            setIsDeleteConfirm(false);
          }
        }}
        onCancel={() => setIsDeleteConfirm(false)}
      />

      {updatingProjectError && (
        <div className="text-sm text-danger" role="alert">
          <p>{updatingProjectError}</p>
        </div>
      )}
      {deletingProjectError && (
        <div className="text-sm text-danger" role="alert">
          <p>{deletingProjectError}</p>
        </div>
      )}
    </div>
  );
}
