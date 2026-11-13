import { Link, useLocation, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';

import { useGuitars } from '../api/get-guitars';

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
  const items = valid ? result.data?.items : undefined;
  const location = useLocation();
  return (
    <EntityDirectory
      title="Guitars"
      action={
        user && (
          <button
            type="button"
            onClick={() => void navigate('/guitars/create')}
          >
            Add Guitar
          </button>
        )
      }
      search={
        <DirectorySearch
          key={location.search}
          label="Name"
          initial={params.name}
          maxLength={100}
          variant="directory"
          onSearch={(name) => pagination.setFilter('n', name)}
        />
      }
      page={params.page}
      pageSize={params.pageSize}
      pagination={result.data?.pagination}
      loading={result.isFetching}
      onPage={pagination.setPage}
      feedback={
        <>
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
        </>
      }
      itemCount={items?.length}
      emptyMessage={
        params.name ? 'No guitars found for your search!' : 'No guitars found.'
      }
      headings={
        <>
          <th scope="col" className={table.primary}>
            Name
          </th>
          <th scope="col">Brand</th>
          <th scope="col">Luthier</th>
        </>
      }
    >
      {items?.map((guitar) => (
        <tr key={guitar.id}>
          <td>
            <Link
              to={`/guitars/${guitar.id}`}
              state={{
                directory: location.pathname + location.search + location.hash,
              }}
            >
              {guitar.name}
            </Link>
          </td>
          <td>{guitar.brand?.name ?? '\u2014'}</td>
          <td>{guitar.luthier?.name ?? '\u2014'}</td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
