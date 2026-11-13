import { useState } from 'react';
import { MdArrowBack, MdArrowForward } from 'react-icons/md';

import type { Pagination } from '@/types/pagination';

import styles from './pagination-controls.module.css';

type Props = {
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  variant?: 'default' | 'directory';
};

export function PaginationControls({
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  onPageSize,
  variant = 'default',
}: Props) {
  const [size, setSize] = useState(String(pageSize));
  const sizeValid =
    /^\d+$/.test(size) && Number(size) >= 5 && Number(size) <= 50;
  return (
    <div
      className={`${styles.controls}${variant === 'directory' ? ` ${styles.directory}` : ''}`}
      role="group"
      aria-label="Pagination"
    >
      <div className={styles.buttons}>
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => onPage(page - 1)}
        >
          <MdArrowBack aria-hidden="true" /> Prev
        </button>
        <button
          type="button"
          disabled={!pagination || page >= pagination.totalPages || loading}
          onClick={() => onPage(page + 1)}
        >
          Next <MdArrowForward aria-hidden="true" />
        </button>
      </div>
      {onPageSize && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (sizeValid) onPageSize(Number(size));
          }}
        >
          <p>current page size: {pageSize}</p>
          <div className={styles.pageSizeActions}>
            <input
              aria-label="Page size"
              type="number"
              min={5}
              max={50}
              step={1}
              value={size}
              disabled={loading}
              onChange={(event) => setSize(event.target.value)}
            />
            <button type="submit" disabled={loading || !sizeValid}>
              Execute change page size
            </button>
          </div>
          {!sizeValid && (
            <p role="alert">
              Page size must be a whole number between 5 and 50.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
