'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { getOverview } from '../api/overview';

const clientToday = () => new Intl.DateTimeFormat('en-CA').format(new Date());

const fetchMe = async () => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/me`, {
    credentials: 'include',
  });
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
      <div>
        Error:{' '}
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
        <h1 className="text-2xl font-bold">Hi, {me?.name ?? 'there'}</h1>
        <p className="text-stone-600">Create your first project</p>
        <Link className="text-stone-900 underline" href="/projects">
          Go to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold">Hi, {me?.name ?? 'there'}</h1>
        <p className="text-sm text-stone-500">Today: {today}</p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase">
          Overdue
        </h2>
        {overview.overdue.length === 0 ? (
          <p className="text-sm text-stone-600">Nothing overdue.</p>
        ) : (
          <ul className="flex flex-col gap-2 rounded-xl bg-white px-4 py-3 shadow-sm">
            {overview.overdue.map((task) => (
              <li key={task.id} className="flex flex-col gap-0.5">
                <Link className="font-medium" href={`/tasks/${task.id}`}>
                  {task.name}
                </Link>
                <span className="text-sm text-stone-500">
                  {task.projectName} · {task.priority} · {task.deadline}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase">
          Next 7 days
        </h2>
        {overview.upcoming.length === 0 ? (
          <p className="text-sm text-stone-600">No upcoming deadlines.</p>
        ) : (
          <ul className="flex flex-col gap-2 rounded-xl bg-white px-4 py-3 shadow-sm">
            {overview.upcoming.map((task) => (
              <li key={task.id} className="flex flex-col gap-0.5">
                <Link className="font-medium" href={`/tasks/${task.id}`}>
                  {task.name}
                </Link>
                <span className="text-sm text-stone-500">
                  {task.projectName} · {task.priority} · {task.deadline}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase">
          Projects
        </h2>
        <ul className="grid gap-3">
          {overview.projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="block rounded-xl bg-white px-4 py-3 shadow-sm"
              >
                <div className="font-medium">{project.name}</div>
                <p className="text-sm text-stone-500">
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
