import type { Priority } from '../types';
import { apiFetch } from './client';

type OverviewTask = {
  id: string;
  name: string;
  priority: Priority;
  deadline: string;
  projectId: string;
  projectName: string;
};

type OverviewProject = {
  id: string;
  name: string;
  totalTasks: number;
  completedTasks: number;
  overdueCount: number;
};

type Overview = {
  overdue: OverviewTask[];
  upcoming: OverviewTask[];
  projects: OverviewProject[];
};

const getOverview = async (today: string) => {
  const response = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/overview?today=${encodeURIComponent(today)}`,
    {
      credentials: 'include',
    },
  );
  if (response.status === 401) {
    throw new Error('Unauthorized');
  }
  if (!response.ok) {
    throw new Error('Failed to fetch overview');
  }
  return (await response.json()) as Overview;
};

export { getOverview };
export type { Overview, OverviewTask, OverviewProject };
