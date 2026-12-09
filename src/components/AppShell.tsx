'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePageMotion } from '../lib/pageMotion';
import AppNav from './AppNav';
import MobileNavDrawer from './MobileNavDrawer';

export default function AppShell({
  children,
  onLogout,
}: {
  children: React.ReactNode;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pageMotion = usePageMotion();

  return (
    <div className="min-h-screen bg-canvas text-fg md:flex">
      <aside className="sticky top-0 hidden h-screen max-h-screen w-56 shrink-0 flex-col self-start overflow-y-auto border-r border-line bg-canvas px-4 py-6 md:flex">
        <Link
          href="/"
          className="mb-6 text-sm font-semibold tracking-tight text-fg"
        >
          Task Manager
        </Link>
        <AppNav pathname={pathname} vertical />
        <button
          type="button"
          className="mt-auto cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
          onClick={onLogout}
        >
          Logout
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur md:hidden">
          <span className="text-sm font-semibold tracking-tight">
            Task Manager
          </span>
          <button
            type="button"
            className="ml-auto cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-fg"
            aria-expanded={drawerOpen}
            aria-controls="app-drawer"
            onClick={() => setDrawerOpen(true)}
          >
            Menu
          </button>
        </header>

        <main className="mx-auto w-full max-w-2xl px-4 py-6 md:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              className="flex flex-col gap-6"
              key={pathname}
              {...pageMotion.page}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <MobileNavDrawer
        open={drawerOpen}
        pathname={pathname}
        onClose={() => setDrawerOpen(false)}
        onLogout={onLogout}
      />
    </div>
  );
}
