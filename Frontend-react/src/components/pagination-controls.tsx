import { useState } from 'react';
import { MdArrowBack, MdArrowForward } from 'react-icons/md';
import type { Pagination } from '../lib/pagination';

type Props = {
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
};
export function PaginationControls({
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  onPageSize,
}: Props) {
  const [size, setSize] = useState(String(pageSize));
  const sizeValid =
    /^\d+$/.test(size) && Number(size) >= 5 && Number(size) <= 50;
  return (
    <div className="pagination-controls" aria-label="Pagination">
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
      {pagination && (
        <span>
          {pagination.totalItems && page <= pagination.totalPages
            ? (page - 1) * pageSize + 1
            : 0}
          -
          {page <= pagination.totalPages
            ? Math.min(page * pageSize, pagination.totalItems)
            : 0}{' '}
          of {pagination.totalItems}
        </span>
      )}
      {onPageSize && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (sizeValid) onPageSize(Number(size));
          }}
        >
          <label>
            Items per page{' '}
            <input
              type="number"
              min={5}
              max={50}
              step={1}
              value={size}
              disabled={loading}
              onChange={(event) => setSize(event.target.value)}
            />
          </label>
          <button type="submit" disabled={loading || !sizeValid}>
            Apply page size
          </button>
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
