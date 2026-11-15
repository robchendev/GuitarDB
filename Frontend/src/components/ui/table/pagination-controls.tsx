import { useEffect, useId, useRef, useState } from 'react';
import { MdArrowBack, MdArrowForward } from 'react-icons/md';

import type { Pagination } from '@/types/pagination';

import { Modal } from '../dialog/modal';
import field from '../form/field.module.css';

import styles from './pagination-controls.module.css';

type Props = {
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
};

function pageWindow(page: number, total: number) {
  if (!total) return [];
  const center = Math.min(Math.max(page, 1), total);
  const candidates = [...new Set([1, center - 1, center, center + 1, total])]
    .filter((value) => value >= 1 && value <= total)
    .sort((a, b) => a - b);
  return candidates.flatMap((value, index) => {
    const previous = candidates[index - 1];
    return previous !== undefined && value - previous === 2
      ? [previous + 1, value]
      : [value];
  });
}

function PageJumpDialog({
  total,
  loading,
  go,
  close,
}: {
  total: number;
  loading: boolean;
  go: (page: number) => void;
  close: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const number = Number(value.trim());
  const valid =
    /^\d+$/.test(value.trim()) &&
    Number.isSafeInteger(number) &&
    number >= 1 &&
    number <= total;
  const error = submitted && !valid;
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <Modal title="Go to page" busy={false} onClose={close}>
      <form
        className={styles.jumpForm}
        aria-label="Go to page"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!loading && valid) {
            close();
            go(number);
          }
        }}
      >
        <label htmlFor={id}>Page number</label>
        <input
          className={field.input}
          id={id}
          ref={input}
          type="text"
          inputMode="numeric"
          enterKeyHint="go"
          value={value}
          disabled={loading}
          aria-invalid={error}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
          onChange={(event) => setValue(event.target.value)}
        />
        <p id={`${id}-hint`} className={styles.hint}>
          Pages 1 to {total}.
        </p>
        {error && (
          <p id={`${id}-error`} role="alert">
            Enter a whole page number from 1 to {total}.
          </p>
        )}
        <div className={styles.jumpActions}>
          <button type="submit" disabled={loading}>
            Go
          </button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PageSizeForm({
  pageSize,
  loading,
  onPageSize,
}: {
  pageSize: number;
  loading: boolean;
  onPageSize: (size: number) => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const [size, setSize] = useState(String(pageSize));
  const sizeValid =
    /^\d+$/.test(size) && Number(size) >= 5 && Number(size) <= 50;
  return (
    <form
      className={styles.pageSize}
      onSubmit={(event) => {
        event.preventDefault();
        if (sizeValid) onPageSize(Number(size));
      }}
    >
      <div className={styles.pageSizeActions}>
        <label htmlFor={id}>Page size</label>
        <input
          className={field.input}
          id={id}
          type="number"
          min={5}
          max={50}
          step={1}
          value={size}
          disabled={loading}
          onChange={(event) => setSize(event.target.value)}
          aria-invalid={!sizeValid}
          aria-describedby={sizeValid ? undefined : errorId}
        />
        <button type="submit" disabled={loading || !sizeValid}>
          Apply
        </button>
      </div>
      <p className={styles.applied}>Current: {pageSize}</p>
      {!sizeValid && (
        <p id={errorId} role="alert">
          Page size must be a whole number between 5 and 50.
        </p>
      )}
    </form>
  );
}

export function PaginationControls({
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  onPageSize,
}: Props) {
  const controls = useRef<HTMLDivElement>(null);
  const pendingJump = useRef<number | null>(null);
  const [jumpTrigger, setJumpTrigger] = useState<HTMLButtonElement | null>(
    null,
  );
  const total = pagination?.totalPages ?? 0;
  const pages = pageWindow(page, total);
  const unavailable = loading || total === 0;
  useEffect(() => {
    if (loading || pendingJump.current === null) return;
    if (pendingJump.current === page) {
      const current = controls.current?.querySelector<HTMLButtonElement>(
        'button[aria-current="page"]',
      );
      (current ?? controls.current)?.focus();
    }
    pendingJump.current = null;
  }, [page, loading]);
  function navigate(value: number) {
    pendingJump.current = null;
    if (value !== page) onPage(value);
  }
  function closeJump() {
    setJumpTrigger(null);
    if (jumpTrigger?.isConnected && !jumpTrigger.disabled) jumpTrigger.focus();
    else controls.current?.focus();
  }
  return (
    <div
      ref={controls}
      tabIndex={-1}
      className={styles.controls}
      role="group"
      aria-label="Pagination"
      aria-busy={loading}
    >
      {!pagination ? (
        <span className={styles.pending} role={loading ? 'status' : undefined}>
          {loading ? 'Loading pages...' : 'Pages unavailable'}
        </span>
      ) : (
        <>
          <div className={styles.buttons}>
            <button
              type="button"
              disabled={unavailable || page === 1}
              onClick={() => navigate(1)}
            >
              First
            </button>
            <button
              type="button"
              disabled={unavailable || page <= 1 || page - 1 > total}
              onClick={() => navigate(page - 1)}
            >
              <MdArrowBack aria-hidden="true" /> Prev
            </button>
            {pages.flatMap((value, index) => {
              const previous = pages[index - 1];
              return [
                ...(previous !== undefined && value - previous > 1
                  ? [
                      <button
                        key={`gap-${previous}-${value}`}
                        type="button"
                        disabled={loading}
                        aria-label={`Jump to page; pages ${previous + 1} to ${value - 1} omitted`}
                        aria-haspopup="dialog"
                        aria-expanded={
                          jumpTrigger?.getAttribute('aria-label') ===
                          `Jump to page; pages ${previous + 1} to ${value - 1} omitted`
                        }
                        onClick={(event) => {
                          event.currentTarget.focus();
                          setJumpTrigger(event.currentTarget);
                        }}
                      >
                        ...
                      </button>,
                    ]
                  : []),
                <button
                  key={value}
                  type="button"
                  aria-label={`Page ${value}`}
                  aria-current={value === page ? 'page' : undefined}
                  disabled={loading}
                  onClick={() => navigate(value)}
                >
                  {value}
                </button>,
              ];
            })}
            <button
              type="button"
              disabled={unavailable || page >= total}
              onClick={() => navigate(page + 1)}
            >
              Next <MdArrowForward aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={unavailable || page === total}
              onClick={() => navigate(total)}
            >
              Last
            </button>
          </div>
          {onPageSize && (
            <PageSizeForm
              key={pageSize}
              pageSize={pageSize}
              loading={loading}
              onPageSize={onPageSize}
            />
          )}
          {jumpTrigger?.isConnected && total > 0 && (
            <PageJumpDialog
              total={total}
              loading={loading}
              close={closeJump}
              go={(target) => {
                if (target !== page) {
                  pendingJump.current = target;
                  onPage(target);
                }
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
