import Link from 'next/link';
import type { ProjectSummary } from '../types';

export default function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="card block px-4 py-3 transition-colors duration-150 hover:border-line-strong hover:bg-raised"
    >
      <div className="font-medium">{project.name}</div>
      <p className="text-sm text-muted">
        {project.completedTasks}/{project.totalTasks} done
        {project.overdueCount > 0 ? ` · ${project.overdueCount} overdue` : ''}
      </p>
    </Link>
  );
}
