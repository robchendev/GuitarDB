import { useState } from 'react';
import { Link, useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';

import { useGuitars } from '../api/get-guitars';
import type { Guitar } from '../types/guitar';

import { DeleteGuitarDialog } from './delete-guitar-dialog';
import styles from './guitar-manager.module.css';

export function GuitarManager() {
  const pagination = usePagination();
  const location = useLocation();
  const name = pagination.search.get('n') ?? '';
  const [selected, setSelected] = useState<Guitar | null>(null);
  const result = useGuitars(
    { page: pagination.page, pageSize: pagination.pageSize, name },
    name.length <= 100,
  );
  return (
    <>
      <h2>Guitar Manager</h2>
      <PaginationControls
        key={pagination.pageSize}
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        onPageSize={pagination.setPageSize}
      />
      <DirectorySearch
        key={location.search}
        label="Name"
        initial={name}
        maxLength={100}
        onSearch={(value) => pagination.setFilter('n', value)}
      />
      {name.length > 100 && (
        <ErrorPanel
          error={new Error('Name cannot be more than 100 characters long.')}
        />
      )}
      {result.isFetching && <p role="status">Loading guitars...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <div className={table.scroll}>
          <table className={`${table.admin} ${styles.table}`}>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Name</th>
                <th scope="col" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((guitar) => (
                <tr key={guitar.id}>
                  <td>{guitar.id}</td>
                  <td>
                    <Link to={`/guitars/${guitar.id}`}>{guitar.name}</Link>
                  </td>
                  <td>
                    <button
                      type="button"
                      aria-label={`Delete ${guitar.name}`}
                      onClick={() => setSelected(guitar)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && (
            <p>No guitars found for your search!</p>
          )}
        </div>
      )}
      {selected && (
        <DeleteGuitarDialog guitar={selected} close={() => setSelected(null)} />
      )}
    </>
  );
}
