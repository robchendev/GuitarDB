import type { ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';

import styles from './modal.module.css';

export function Modal({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);
  return (
    <dialog
      className={styles.content}
      ref={ref}
      aria-labelledby={titleId}
      closedby={busy ? 'none' : 'any'}
      onClose={(event) => {
        // StrictMode can queue a cleanup close before reopening the dialog.
        if (!event.currentTarget.open) onClose();
      }}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
    >
      <button type="button" disabled={busy} onClick={onClose}>
        Close
      </button>
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}
