import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useOutletContext,
  useParams,
} from 'react-router';
import { DirectorySearch } from '../../components/directory-search';
import { ErrorPanel } from '../../components/feedback';
import { PaginationControls } from '../../components/pagination-controls';
import { readableDate } from '../../lib/dates';
import { usePagination } from '../../lib/use-pagination';
import { ApiError } from '../../lib/errors';
import { useAuth } from '../auth/use-auth';
import { revisionPath } from '../revisions/models';
import {
  statuses,
  statusFilterSchema,
  userOptions,
  userRevisionsOptions,
  usersOptions,
} from './queries';
import type { Member, UserRevision } from './queries';

export function UserDirectory() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const location = useLocation();
  const result = useQuery(
    usersOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
    ),
  );
  return (
    <>
      <h2>User Directory</h2>
      <DirectorySearch
        key={location.search}
        label="Username"
        initial={username}
        maxLength={20}
        inline
        onSearch={(value) => pagination.setFilter('u', value)}
      />
      {username.length > 20 && (
        <ErrorPanel
          error={new Error('Usernames are at most 20 characters long.')}
        />
      )}
      {result.isFetching && <p role="status">Loading users...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <div className="table-scroll user-directory-results">
          <table className="user-table">
            <thead>
              <tr>
                <th scope="col">Username</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((member) => (
                <tr key={member.id}>
                  <td>
                    {member.username ? (
                      <Link
                        to={`/users/${encodeURIComponent(member.username)}`}
                      >
                        {member.username}
                      </Link>
                    ) : (
                      `Username unavailable (ID: ${member.id})`
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && <p>No users found for your search!</p>}
          <p>
            {result.data.items.length
              ? (pagination.page - 1) * pagination.pageSize + 1
              : 0}
            -
            {result.data.items.length
              ? Math.min(
                  pagination.page * pagination.pageSize,
                  result.data.pagination.totalItems,
                )
              : 0}{' '}
            of {result.data.pagination.totalItems} users.
          </p>
          <PaginationControls
            page={pagination.page}
            pageSize={pagination.pageSize}
            pagination={result.data.pagination}
            loading={result.isFetching}
            onPage={pagination.setPage}
          />
        </div>
      )}
    </>
  );
}

export function UserFrame() {
  const { username } = useParams();
  const { user } = useAuth();
  const result = useQuery(userOptions(username));
  if (!username || username.length > 20)
    return <ErrorPanel error={new Error('Invalid username.')} />;
  if (result.isPending) return <p role="status">Loading user...</p>;
  if (result.isError) {
    if (result.error instanceof ApiError && result.error.status === 404)
      return (
        <>
          <h1>Member Not Found</h1>
          <Link to="/users">All Users</Link>
        </>
      );
    return (
      <ErrorPanel
        error={result.error}
        retry={() => {
          void result.refetch();
        }}
      />
    );
  }
  const member = result.data;
  const base = `/users/${encodeURIComponent(member.username ?? username)}`;
  return (
    <>
      <nav className="tabs" aria-label="User">
        {member.id !== user?.id && <Link to="/users">&lt;&lt; All Users</Link>}
        <NavLink to={base} end>
          Details
        </NavLink>
        <NavLink to={`${base}/contributions`}>Contributions</NavLink>
        {member.id === user?.id && (
          <NavLink to={`${base}/revisions`}>My Revisions</NavLink>
        )}
      </nav>
      <Outlet context={member} />
    </>
  );
}
export function UserProfile() {
  const member = useOutletContext<Member>();
  return (
    <>
      <h1>{member.username ?? 'Username unavailable'}</h1>
      <p>ID: {member.id}</p>
    </>
  );
}

function RevisionLink({ revision }: { revision: UserRevision }) {
  if (revision.entityType !== 'Guitar')
    return (
      <span>
        r{revision.id} ({revision.entityType} page unavailable)
      </span>
    );
  if (
    revision.entityId === null &&
    (revision.status === 'Committed' || revision.parentRevisionId !== null)
  )
    return <span>r{revision.id} (guitar deleted)</span>;
  return (
    <Link
      to={`${revisionPath({ guitarId: revision.entityId, id: revision.id })}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
    >
      r{revision.id}
    </Link>
  );
}
function StatusFilters({
  applied,
  apply,
}: {
  applied: z.infer<typeof statusFilterSchema>;
  apply: (values: string[]) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(z.object({ statuses: statusFilterSchema })),
    defaultValues: { statuses: applied },
  });
  return (
    <form
      className="status-filters"
      onSubmit={(event) => {
        void handleSubmit((values) => apply(values.statuses))(event);
      }}
    >
      <fieldset>
        <legend>statuses</legend>
        {statuses.map((status) => (
          <label key={status.value}>
            <input
              type="checkbox"
              value={status.value}
              {...register('statuses')}
            />
            {status.label}
          </label>
        ))}
      </fieldset>
      {errors.statuses && (
        <ErrorPanel error={new Error('Choose a valid revision status.')} />
      )}
      <button type="submit">Requery</button>
    </form>
  );
}
function UserHistory({ contributions }: { contributions: boolean }) {
  const member = useOutletContext<Member>();
  const { user } = useAuth();
  const location = useLocation();
  const pagination = usePagination();
  const rawStatus = pagination.search.get('status') ?? '';
  const applied = rawStatus ? rawStatus.split(',') : [];
  const parsedStatus = statusFilterSchema.safeParse(applied);
  const valid = parsedStatus.success;
  const result = useQuery({
    ...userRevisionsOptions(
      member.id,
      { page: pagination.page, pageSize: pagination.pageSize },
      contributions ? '' : rawStatus,
      contributions,
    ),
    enabled:
      Boolean(user) && (contributions || (user?.id === member.id && valid)),
  });
  if (!user)
    return (
      <Navigate
        replace
        to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search })}`}
      />
    );
  if (!contributions && user.id !== member.id)
    return (
      <ErrorPanel
        error={new Error('You can only view your own My Revisions page.')}
      />
    );
  return (
    <>
      <h2>
        {contributions
          ? `Contribution History: ${member.username}`
          : `Pending Revisions for ${member.username}`}
      </h2>
      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      {!contributions && (
        <StatusFilters
          key={rawStatus}
          applied={parsedStatus.success ? parsedStatus.data : []}
          apply={(values) => {
            const next = values.join(',');
            if (next === rawStatus && pagination.page === 1)
              void result.refetch();
            else pagination.update({ status: next }, true);
          }}
        />
      )}
      {!valid && !contributions && (
        <ErrorPanel
          error={
            new Error(
              'Invalid revision status in the URL. Choose statuses and requery.',
            )
          }
        />
      )}
      {result.isFetching && <p role="status">Loading revisions...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <div className="table-scroll">
          <table className="history-table user-history">
            <thead>
              <tr>
                {[
                  'Version',
                  'MetadataID',
                  'Date',
                  'Type',
                  'Name',
                  'Comment',
                ].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((revision) => (
                <tr key={revision.id}>
                  <td>
                    {revision.version ? `v${revision.version}` : 'pending'}
                  </td>
                  <td>
                    <RevisionLink revision={revision} />
                  </td>
                  <td>
                    {readableDate(revision.updatedAt ?? revision.createdAt)}
                  </td>
                  <td>{revision.entityType}</td>
                  <td>{revision.entityName}</td>
                  <td>{revision.comment}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && (
            <p>
              {contributions
                ? 'No contributions found!'
                : 'No revisions found!'}
            </p>
          )}
        </div>
      )}
    </>
  );
}
export function UserContributions() {
  return <UserHistory contributions />;
}
export function MyRevisions() {
  return <UserHistory contributions={false} />;
}
