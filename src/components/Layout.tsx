'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    setIsLoading(true);
    const fetchMe = async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/me`, {
        credentials: 'include',
      });
      if (res.status === 401) {
        router.push('/login');
      } else {
        setIsLoading(false);
      }
    };
    void fetchMe();
  }, [router]);

  const navLinkClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
      active ? 'bg-raised text-fg' : 'text-muted hover:bg-surface hover:text-fg'
    }`;

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/80 backdrop-blur">
        <nav
          aria-label="Main"
          className="mx-auto flex w-full max-w-2xl items-center gap-1 px-4 py-3"
        >
          <Link
            href="/"
            className="mr-3 text-sm font-semibold tracking-tight text-fg"
          >
            Task Manager
          </Link>
          <Link
            href="/"
            className={navLinkClass(pathname === '/')}
            aria-current={pathname === '/' ? 'page' : undefined}
          >
            Home
          </Link>
          <Link
            href="/tasks"
            className={navLinkClass(pathname === '/tasks')}
            aria-current={pathname === '/tasks' ? 'page' : undefined}
            prefetch={true}
          >
            Tasks
          </Link>
          <Link
            href="/projects"
            className={navLinkClass(
              pathname === '/projects' || pathname.startsWith('/projects/'),
            )}
            aria-current={
              pathname === '/projects' || pathname.startsWith('/projects/')
                ? 'page'
                : undefined
            }
          >
            Projects
          </Link>
          <button
            onClick={() => {
              fetch(`${process.env.NEXT_PUBLIC_API_URL}/logout`, {
                method: 'POST',
                credentials: 'include',
              }).then(() => {
                router.push('/login');
              });
            }}
            className="ml-auto cursor-pointer rounded-lg px-3 py-1.5 text-sm text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
          >
            Logout
          </button>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        {!isLoading && (
          <AnimatePresence mode="wait">
            <motion.div
              className="flex flex-col gap-6"
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}
