'use client';
import { useEffect, useId, useRef } from 'react';

export default function Modal({
  open,
  onClose,
  title,
  alert = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  alert?: boolean;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (dialog.open) return;
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      return;
    }
    if (dialog.open) {
      dialog.close();
    }
    // Back to the button that opened it, unless that button is gone (its row was deleted).
    if (returnFocusRef.current?.isConnected) {
      returnFocusRef.current.focus();
    }
    returnFocusRef.current = null;
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      role={alert ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      className="m-auto w-[min(100%-2rem,28rem)] rounded-xl border border-line bg-canvas p-0 text-fg shadow-xl backdrop:bg-black/60"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            className="cursor-pointer rounded-md px-2 py-1 text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
