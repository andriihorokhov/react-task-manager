'use client';
import Link from 'next/link';

export default function AppNav({
  pathname,
  vertical,
  onNavigate,
}: {
  pathname: string;
  vertical: boolean;
  onNavigate?: () => void;
}) {
  const linkClass = (active: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
      active ? 'bg-raised text-fg' : 'text-muted hover:bg-surface hover:text-fg'
    }`;

  const items = [
    { href: '/', label: 'Home', active: pathname === '/' },
    {
      href: '/tasks',
      label: 'Tasks',
      active: pathname === '/tasks',
    },
    {
      href: '/projects',
      label: 'Projects',
      active: pathname === '/projects' || pathname.startsWith('/projects/'),
    },
  ] as const;

  return (
    <ul
      className={
        vertical ? 'flex flex-col gap-1' : 'flex flex-wrap items-center gap-1'
      }
    >
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className={linkClass(item.active)}
            aria-current={item.active ? 'page' : undefined}
            onClick={onNavigate}
            prefetch={item.href === '/tasks'}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
