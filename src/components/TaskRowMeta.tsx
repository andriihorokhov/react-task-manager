import Link from 'next/link';
import type { Priority } from '../types';

const priorityClass: Record<Priority, string> = {
  high: 'border-danger-line bg-danger-soft text-danger',
  medium: 'border-accent/40 bg-accent-soft text-accent-text',
  low: 'border-line-strong bg-surface text-muted',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={`rounded-md border px-1.5 py-0.5 text-xs font-medium capitalize ${priorityClass[priority]}`}
    >
      {priority}
    </span>
  );
}

export function ProjectBadge({
  projectId,
  name,
}: {
  projectId: string;
  name: string;
}) {
  return (
    <Link
      href={`/projects/${projectId}`}
      className="max-w-[9rem] truncate rounded-md border border-line-strong bg-surface px-1.5 py-0.5 text-xs text-muted transition-colors duration-150 hover:bg-raised hover:text-fg"
    >
      {name}
    </Link>
  );
}

export function DeadlineBadge({ deadline }: { deadline: string }) {
  return (
    <span className="rounded-md border border-line-strong bg-surface px-1.5 py-0.5 text-xs text-muted tabular-nums">
      {deadline}
    </span>
  );
}
