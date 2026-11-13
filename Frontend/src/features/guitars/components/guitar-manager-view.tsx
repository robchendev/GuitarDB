import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import type { Pagination } from '@/types/pagination';

import type { Guitar } from '../types/guitar';

import styles from './guitar-manager.module.css';

export function GuitarManagerView({
  guitars,
  search,
  feedback,
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  onPageSize,
  onSelect,
}: {
  guitars: Guitar[] | undefined;
  search: ReactNode;
  feedback: ReactNode;
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onSelect: (guitar: Guitar) => void;
}) {
  return (
    <EntityDirectory
      title="Guitar Manager"
      search={search}
      feedback={feedback}
      page={page}
      pageSize={pageSize}
      pagination={pagination}
      loading={loading}
      onPage={onPage}
      onPageSize={onPageSize}
      itemCount={guitars?.length}
      emptyMessage="No guitars found for your search!"
      tableClassName={styles.table}
      headings={
        <>
          <th scope="col">ID</th>
          <th scope="col">Name</th>
          <th scope="col">Actions</th>
        </>
      }
    >
      {guitars?.map((guitar) => (
        <tr key={guitar.id}>
          <td>{guitar.id}</td>
          <td>
            <Link to={`/guitars/${guitar.id}`}>{guitar.name}</Link>
          </td>
          <td>
            <button
              type="button"
              aria-label={`Delete ${guitar.name}`}
              onClick={() => onSelect(guitar)}
            >
              Delete
            </button>
          </td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
