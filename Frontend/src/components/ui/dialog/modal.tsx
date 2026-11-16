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
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog
      className={styles.content}
      ref={ref}
      aria-labelledby={titleId}
      aria-busy={busy}
      closedby={busy ? 'none' : 'any'}
      onClose={(event) => {
        // StrictMode can queue a cleanup close before reopening the dialog.
        if (!event.currentTarget.open) onClose();
      }}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
    >
      <div className={styles.heading}>
        <h2 id={titleId}>{title}</h2>
        <button type="button" disabled={busy} onClick={onClose}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}
