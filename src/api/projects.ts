import type { Project, ProjectSummary } from '../types';
import { apiFetch } from './client';
const API_URL: string = `${process.env.NEXT_PUBLIC_API_URL}/projects`;

function throwIfNotOk(response: Response, message: string) {
  if (response.ok) return;
  if (response.status === 401) {
    throw new Error('Unauthorized');
  }
  throw new Error(message);
}

const getProjects = async (today: string) => {
  const response = await apiFetch(
    `${API_URL}?today=${encodeURIComponent(today)}`,
    {
      credentials: 'include',
    },
  );
  throwIfNotOk(response, 'Failed to fetch projects');
  return (await response.json()) as ProjectSummary[];
};

const getProject = async (id: string) => {
  const response = await apiFetch(`${API_URL}/${id}`, {
    credentials: 'include',
  });
  throwIfNotOk(response, 'Failed to fetch project');
  return (await response.json()) as Project;
};

const createProject = async (name: string, description: string) => {
  const response = await apiFetch(API_URL, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, description }),
  });
  throwIfNotOk(response, 'Failed to create project');
  return (await response.json()) as Pick<
    Project,
    'id' | 'name' | 'description'
  >;
};

const updateProject = async (id: string, name: string, description: string) => {
  const response = await apiFetch(`${API_URL}/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, description }),
  });
  throwIfNotOk(response, 'Failed to update project');
  return (await response.json()) as Pick<
    Project,
    'id' | 'name' | 'description'
  >;
};

const deleteProject = async (id: string) => {
  const response = await apiFetch(`${API_URL}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  throwIfNotOk(response, 'Failed to delete project');
};

export { getProjects, getProject, createProject, updateProject, deleteProject };
