'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { usePageMotion } from '../lib/pageMotion';
import AppNav from './AppNav';

export default function MobileNavDrawer({
  open,
  pathname,
  onClose,
  onLogout,
}: {
  open: boolean;
  pathname: string;
  onClose: () => void;
  onLogout: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const pageMotion = usePageMotion();
  useFocusTrap(panelRef, open, onClose);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden" role="presentation">
          <motion.button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60"
            onClick={onClose}
            {...pageMotion.drawerBackdrop}
          />
          <motion.aside
            ref={panelRef}
            id="app-drawer"
            aria-label="Main menu"
            className="relative flex h-full w-[min(100%,18rem)] flex-col gap-6 border-r border-line bg-canvas px-4 py-6 shadow-xl"
            {...pageMotion.drawerPanel}
          >
            <Link
              href="/"
              className="text-sm font-semibold tracking-tight text-fg"
              onClick={onClose}
            >
              Task Manager
            </Link>
            <AppNav pathname={pathname} vertical onNavigate={onClose} />
            <button
              type="button"
              className="mt-auto cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
              onClick={() => {
                onClose();
                onLogout();
              }}
            >
              Logout
            </button>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
