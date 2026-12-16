'use client';
import { useEffect, useRef } from 'react';
import Button from './Button';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Start on Cancel, not on the destructive button: Enter by habit must not delete.
  useEffect(() => {
    if (open) {
      cancelRef.current?.focus();
    }
  }, [open]);

  return (
    <Modal open={open} onClose={onCancel} title={title} alert>
      <p className="text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-2">
        <Button
          ref={cancelRef}
          variant="tertiary"
          type="button"
          onClick={onCancel}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          type="button"
          onClick={onConfirm}
          disabled={pending}
        >
          {pending ? 'Deleting...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
