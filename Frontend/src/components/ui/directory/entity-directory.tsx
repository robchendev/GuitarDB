import type { ReactNode } from 'react';

import type { Pagination } from '@/types/pagination';

import { PaginationControls } from '../table/pagination-controls';
import table from '../table/table.module.css';

import styles from './entity-directory.module.css';

export function EntityDirectory({
  title,
  action,
  search,
  toolbar,
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  onPageSize,
  feedback,
  itemCount,
  emptyMessage,
  headings,
  tableClassName,
  children,
}: {
  title: string;
  action?: ReactNode;
  search: ReactNode;
  toolbar?: ReactNode;
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  feedback?: ReactNode;
  itemCount: number | undefined;
  emptyMessage: string;
  headings: ReactNode;
  tableClassName?: string | undefined;
  children: ReactNode;
}) {
  const displayedPage = pagination?.currentPage ?? page;
  const first = itemCount ? (displayedPage - 1) * pageSize + 1 : 0;
  const last = itemCount ? first + itemCount - 1 : 0;
  return (
    <div className={styles.directory}>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {action && <div className={styles.action}>{action}</div>}
      </div>
      {search}
      {toolbar}
      <div className={styles.pagination}>
        <PaginationControls
          page={displayedPage}
          pageSize={pageSize}
          pagination={pagination}
          loading={loading}
          onPage={onPage}
          {...(onPageSize ? { onPageSize } : {})}
        />
        {itemCount !== undefined && pagination && (
          <p>
            {first}-{last} of {pagination.totalItems}
          </p>
        )}
      </div>
      {feedback}
      {itemCount !== undefined && (
        <div
          className={table.scroll}
          aria-busy={loading}
          role="region"
          aria-label={`${title} results`}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Scrollable results need keyboard access.
          tabIndex={0}
        >
          {itemCount ? (
            <table
              className={`${table.base} ${table.directory}${tableClassName ? ` ${tableClassName}` : ''}`}
            >
              <thead>
                <tr>{headings}</tr>
              </thead>
              <tbody>{children}</tbody>
            </table>
          ) : (
            <p>{emptyMessage}</p>
          )}
        </div>
      )}
    </div>
  );
}
