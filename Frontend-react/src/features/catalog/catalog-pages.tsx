import { useQuery } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useParams } from 'react-router';
import { MdArrowBack, MdArrowForward } from 'react-icons/md';
import { z } from 'zod';
import { ErrorPanel } from '../../components/feedback';
import { LegacyLink } from '../../components/legacy-link';
import { TextInput } from '../../components/text-input';
import { ApiError } from '../../lib/errors';
import { useAuth } from '../auth/use-auth';
import { guitarOptions, useGuitars } from './use-guitars';
import { usePaginatedDirectory } from './use-paginated-directory';

const searchSchema = z.object({
  name: z.string().max(100, 'Name cannot be more than 100 characters long.'),
});
function SearchForm({
  name,
  onSearch,
}: {
  name: string;
  onSearch: (name: string) => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: { name },
  });
  return (
    <form
      className="catalog-search"
      noValidate
      onSubmit={(event) => {
        void handleSubmit((values) => onSearch(values.name))(event);
      }}
    >
      <TextInput
        label="Name"
        {...register('name')}
        error={errors.name?.message}
      />
      <div>
        <button type="submit">Search</button>{' '}
        <button
          type="button"
          onClick={() => {
            reset({ name: '' });
            onSearch('');
          }}
        >
          Reset
        </button>
      </div>
    </form>
  );
}

export function GuitarDirectory() {
  const { user } = useAuth();
  const { params, update } = usePaginatedDirectory();
  const valid = searchSchema.safeParse({ name: params.name }).success;
  const result = useGuitars(params, valid);
  const location = useLocation();
  const pagination = result.data?.pagination;
  return (
    <>
      <h2>Guitars</h2>
      {user && <LegacyLink to="/guitars/create">Add Guitar</LegacyLink>}
      <div className="pagination-controls" aria-label="Pagination">
        <button
          type="button"
          disabled={params.page === 1 || result.isFetching}
          onClick={() => update({ ...params, page: params.page - 1 })}
        >
          <MdArrowBack aria-hidden="true" /> Prev
        </button>
        <button
          type="button"
          disabled={
            !pagination ||
            params.page >= pagination.totalPages ||
            result.isFetching
          }
          onClick={() => update({ ...params, page: params.page + 1 })}
        >
          Next <MdArrowForward aria-hidden="true" />
        </button>
        {pagination && (
          <span>
            {pagination.totalItems && result.data?.items.length
              ? (params.page - 1) * params.pageSize + 1
              : 0}
            -
            {result.data?.items.length
              ? Math.min(params.page * params.pageSize, pagination.totalItems)
              : 0}{' '}
            of {pagination.totalItems}
          </span>
        )}
      </div>
      <SearchForm
        key={location.search}
        name={params.name}
        onSearch={(name) => update({ page: 1, pageSize: 20, name })}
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
        <LegacyLink to={`/guitars/${id}/edit`}>Edit</LegacyLink>
        <LegacyLink to={`/guitars/${id}/revisions`}>History</LegacyLink>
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
