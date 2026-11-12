import { Link, useLocation, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';

import { useGuitars } from '../api/get-guitars';

import styles from './guitar-directory.module.css';

export function GuitarDirectory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const pagination = usePagination();
  const params = {
    page: pagination.page,
    pageSize: pagination.pageSize,
    name: pagination.search.get('n') ?? '',
  };
  const valid = params.name.length <= 100;
  const result = useGuitars(params, valid);
  const location = useLocation();
  return (
    <>
      <h2>Guitars</h2>
      {user && (
        <button type="button" onClick={() => void navigate('/guitars/create')}>
          Add Guitar
        </button>
      )}
      <PaginationControls
        page={params.page}
        pageSize={params.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      <DirectorySearch
        key={location.search}
        label="Name"
        initial={params.name}
        maxLength={100}
        onSearch={(name) => pagination.setFilter('n', name)}
      />
      {!valid && (
        <ErrorPanel
          error={
            new Error(
              'Name cannot be more than 100 characters long. Correct the search to continue.',
            )
          }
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
      {valid && result.data && (
        <div aria-busy={result.isFetching}>
          {result.data.items.length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Name</th>
                </tr>
              </thead>
              <tbody>
                {result.data.items.map((guitar) => (
                  <tr key={guitar.id}>
                    <td>{guitar.id}</td>
                    <td>
                      <Link
                        to={`/guitars/${guitar.id}`}
                        state={{
                          directory:
                            location.pathname + location.search + location.hash,
                        }}
                      >
                        {guitar.name}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>
              {params.name
                ? 'No guitars found for your search!'
                : 'No guitars found.'}
            </p>
          )}
        </div>
      )}
    </>
  );
}
