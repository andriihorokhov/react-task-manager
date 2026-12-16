'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { getOverview } from '../api/overview';
import { DeadlineBadge } from './TaskRowMeta';
import { apiFetch } from '../api/client';

const clientToday = () => new Intl.DateTimeFormat('en-CA').format(new Date());

const fetchMe = async () => {
  const response = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/me`);
  if (!response.ok) {
    throw new Error('Failed to fetch profile');
  }
  return (await response.json()) as { name: string };
};

export default function Dashboard() {
  const today = clientToday();
  const {
    data: me,
    isLoading: meLoading,
    error: meError,
  } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });
  const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewError,
  } = useQuery({
    queryKey: ['overview', today],
    queryFn: () => getOverview(today),
  });

  if (meLoading || overviewLoading) {
    return <div>Loading...</div>;
  }

  if (meError || overviewError || !overview) {
    return (
      <div role="alert">
        {meError instanceof Error
          ? meError.message
          : overviewError instanceof Error
            ? overviewError.message
            : 'Failed to load overview'}
      </div>
    );
  }

  if (overview.projects.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Hi, {me?.name ?? 'there'}
        </h1>
        <p className="text-muted">Create your first project</p>
        <Link className="text-accent-text underline" href="/projects">
          Go to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          Hi, {me?.name ?? 'there'}
        </h1>
        <p className="text-sm text-muted">Today: {today}</p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-medium tracking-wider text-faint uppercase">
          Overdue
        </h2>
        {overview.overdue.length === 0 ? (
          <p className="text-sm text-muted">Nothing overdue.</p>
        ) : (
          <ul className="card flex flex-col divide-y divide-line px-4">
            {overview.overdue.map((task) => (
              <li key={task.id} className="flex flex-col gap-0.5 py-3">
                <Link
                  className="font-medium hover:underline"
                  href={`/tasks/${task.id}`}
                >
                  {task.name}
                </Link>
                <span className="flex flex-wrap items-center justify-between gap-1.5 text-sm text-muted">
                  <span>
                    {task.projectName} · {task.priority}
                  </span>
                  <DeadlineBadge deadline={task.deadline} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-medium tracking-wider text-faint uppercase">
          Next 7 days
        </h2>
        {overview.upcoming.length === 0 ? (
          <p className="text-sm text-muted">No upcoming deadlines.</p>
        ) : (
          <ul className="card flex flex-col divide-y divide-line px-4">
            {overview.upcoming.map((task) => (
              <li key={task.id} className="flex flex-col gap-0.5 py-3">
                <Link
                  className="font-medium hover:underline"
                  href={`/tasks/${task.id}`}
                >
                  {task.name}
                </Link>
                <span className="flex flex-wrap items-center justify-between gap-1.5 text-sm text-muted">
                  <span>
                    {task.projectName} · {task.priority}
                  </span>
                  <DeadlineBadge deadline={task.deadline} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-medium tracking-wider text-faint uppercase">
          Projects
        </h2>
        <ul className="grid gap-3">
          {overview.projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="card block px-4 py-3 transition-colors duration-150 hover:border-line-strong hover:bg-raised"
              >
                <div className="font-medium">{project.name}</div>
                <p className="text-sm text-muted">
                  {project.completedTasks}/{project.totalTasks} done
                  {project.overdueCount > 0
                    ? ` · ${project.overdueCount} overdue`
                    : ''}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
