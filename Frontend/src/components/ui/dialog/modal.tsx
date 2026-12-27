import type { ReactNode, RefObject } from 'react';
import { useEffect, useId, useRef } from 'react';

import styles from './modal.module.css';

export function Modal({
  title,
  busy,
  onClose,
  children,
  initialFocus,
  className,
}: {
  title: string;
  busy: boolean;
  onClose: (restoreFocus: boolean) => void;
  children: ReactNode;
  initialFocus?: RefObject<HTMLElement | null>;
  className?: string | undefined;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const restoreFocus = useRef(true);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();
    initialFocus?.current?.focus();
    return () => {
      dialog?.close();
      if (
        restoreFocus.current &&
        opener instanceof HTMLElement &&
        opener.isConnected
      )
        opener.focus();
    };
  }, [initialFocus]);
  return (
    <dialog
      className={`${styles.content} ${className ?? ''}`}
      ref={ref}
      aria-labelledby={titleId}
      aria-busy={busy}
      closedby={busy ? 'none' : 'any'}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          restoreFocus.current = false;
      }}
      onClose={(event) => {
        // StrictMode can queue a cleanup close before reopening the dialog.
        if (!event.currentTarget.open) onClose(restoreFocus.current);
      }}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
    >
      <div className={styles.heading}>
        <h2 id={titleId}>{title}</h2>
        <button type="button" disabled={busy} onClick={() => onClose(true)}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}
