import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router';
import { z } from 'zod';
import { DirectorySearch } from '../../components/directory-search';
import { ErrorPanel } from '../../components/feedback';
import { PaginationControls } from '../../components/pagination-controls';
import { ApiError } from '../../lib/errors';
import { usePagination } from '../../lib/use-pagination';
import { useAuth } from '../auth/use-auth';
import { guitarOptions, useGuitars } from './use-guitars';

export function GuitarDirectory() {
  const { user } = useAuth();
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
      {user && <Link to="/guitars/create">Add Guitar</Link>}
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
        onSearch={(name) => {
          if (name) pagination.update({ n: name, s: '20' }, true);
          else pagination.reset();
        }}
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
            <table className="guitar-table">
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

const directoryState = z.object({
  directory: z.string().regex(/^\/guitars(?:[?#]|$)/),
});
export function GuitarDetails() {
  const { id: rawId } = useParams();
  const id = Number(rawId);
  const validId =
    /^[1-9]\d*$/.test(rawId ?? '') &&
    Number.isSafeInteger(id) &&
    id <= 2_147_483_647;
  const result = useQuery({ ...guitarOptions(id), enabled: validId });
  const location = useLocation();
  const state = directoryState.safeParse(location.state);
  const directory = state.success ? state.data.directory : '/guitars';
  const guitar = result.data;
  if (
    !validId ||
    (result.error instanceof ApiError && result.error.status === 404)
  ) {
    return (
      <>
        <h1>Guitar Not Found</h1>
        <Link to={directory}>All Guitars</Link>
      </>
    );
  }
  return (
    <>
      <nav className="tabs" aria-label="Guitar">
        <Link to={directory}>All Guitars</Link>
        <Link to={`/guitars/${id}`} aria-current="page" className="active">
          Details
        </Link>
        <Link to={`/guitars/${id}/edit`}>Edit</Link>
        <Link to={`/guitars/${id}/revisions`}>History</Link>
      </nav>
      {result.isFetching && <p role="status">Loading guitar...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {guitar && (
        <>
          <h1>{guitar.name}</h1>
          <p>ID: {guitar.id}</p>
          <p>Name: {guitar.name}</p>
          <p>Luthier: {guitar.luthier?.name}</p>
          <p>Description:</p>
          <div className="description">
            {guitar.description
              ?.split('\n')
              .filter((paragraph) => paragraph.trim())
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
          </div>
        </>
      )}
    </>
  );
}
