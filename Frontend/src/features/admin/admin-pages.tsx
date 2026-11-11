import { useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';
import { DirectorySearch } from '../../components/directory-search';
import { ErrorPanel } from '../../components/feedback';
import { Modal } from '../../components/modal';
import { PaginationControls } from '../../components/pagination-controls';
import {
  getServerDiagnostic,
  subscribeServerDiagnostics,
} from '../../lib/errors';
import { notify } from '../../lib/notifications';
import { usePagination } from '../../lib/use-pagination';
import { useAuth } from '../auth/use-auth';
import { useGuitars } from '../catalog/use-guitars';
import type { Guitar } from '../catalog/models';
import {
  adminUsersOptions,
  availableRoles,
  rolesSchema,
  useDeleteGuitar,
  useEditRoles,
} from './queries';
import type { AdminUser } from './queries';

function RoleDialog({
  member,
  close,
}: {
  member: AdminUser;
  close: () => void;
}) {
  const { user } = useAuth();
  const mutation = useEditRoles();
  const initial = rolesSchema.safeParse(member.roles);
  const self = member.id === user?.id;
  const schema = z
    .object({ roles: rolesSchema })
    .refine((value) => !self || value.roles.includes('Admin'), {
      path: ['roles'],
      message: 'Admins cannot remove their own Admin role.',
    });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { roles: initial.success ? [...initial.data] : [] },
  });
  return (
    <Modal
      title={`Edit roles for ${member.username ?? `user ${member.id}`}`}
      busy={mutation.isPending}
      onClose={close}
    >
      {!initial.success && (
        <ErrorPanel
          error={
            new Error('This user has unsupported roles. Reload before editing.')
          }
        />
      )}
      <form
        onSubmit={(event) => {
          void handleSubmit((values) => {
            if (member.username === null) {
              notify(
                'This user has no username and cannot be edited.',
                'error',
              );
              return;
            }
            mutation.mutate(
              { username: member.username, roles: values.roles },
              {
                onSuccess: () => {
                  close();
                  notify(
                    `Roles modified for ${member.username}. Active sessions receive role changes when they sign in again.`,
                  );
                },
              },
            );
          })(event);
        }}
      >
        <fieldset disabled={mutation.isPending || !initial.success}>
          <legend>Active Roles</legend>
          {availableRoles.map((role) => (
            <label key={role} className="role-checkbox">
              <input
                type="checkbox"
                value={role}
                {...register('roles')}
                disabled={self && role === 'Admin'}
              />
              {role}
            </label>
          ))}
        </fieldset>
        {self && <p>You cannot remove your own Admin role.</p>}
        {errors.roles && (
          <ErrorPanel
            error={new Error(errors.roles.message ?? 'Choose valid roles.')}
          />
        )}
        {mutation.isError && <ErrorPanel error={mutation.error} />}
        <button
          type="submit"
          disabled={
            mutation.isPending || !initial.success || member.username === null
          }
        >
          {mutation.isPending ? 'Saving...' : 'Submit roles'}
        </button>
      </form>
    </Modal>
  );
}

export function UserManager() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const location = useLocation();
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const result = useQuery(
    adminUsersOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
    ),
  );
  return (
    <>
      <h2>User Manager</h2>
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
        label="Username"
        initial={username}
        maxLength={20}
        onSearch={(value) => {
          if (value) pagination.update({ u: value, s: '20' }, true);
          else pagination.reset();
        }}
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
        <div className="table-scroll">
          <table className="history-table">
            <thead>
              <tr>
                {['ID', 'Username', 'Active Roles', 'Actions'].map((title) => (
                  <th key={title} scope="col">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((member) => (
                <tr key={member.id}>
                  <td>{member.id}</td>
                  <td>{member.username ?? 'Username unavailable'}</td>
                  <td>{[...member.roles].sort().join(', ') || 'None'}</td>
                  <td>
                    <button
                      type="button"
                      disabled={member.username === null}
                      onClick={() => setSelected(member)}
                    >
                      Edit Roles
                      {member.username ? ` for ${member.username}` : ''}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && <p>No users found for your search!</p>}
        </div>
      )}
      {selected && (
        <RoleDialog member={selected} close={() => setSelected(null)} />
      )}
    </>
  );
}

function DeleteDialog({
  guitar,
  close,
}: {
  guitar: Guitar;
  close: () => void;
}) {
  const mutation = useDeleteGuitar();
  return (
    <Modal
      title={`Confirm deletion for "${guitar.name}"`}
      busy={mutation.isPending}
      onClose={close}
    >
      <p>
        Are you sure you want to delete this Guitar? Existing references to this
        guitar will be cleared.
      </p>
      {mutation.isError && <ErrorPanel error={mutation.error} />}
      <div className="bottom-row">
        <button type="button" disabled={mutation.isPending} onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() =>
            mutation.mutate(guitar.id, {
              onSuccess: () => {
                close();
                notify(`Guitar '${guitar.name}' deleted`);
              },
            })
          }
        >
          {mutation.isPending ? 'Deleting...' : 'Delete guitar'}
        </button>
      </div>
    </Modal>
  );
}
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
        onSearch={(value) => {
          if (value) pagination.update({ n: value, s: '20' }, true);
          else pagination.reset();
        }}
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
        <div className="table-scroll">
          <table className="history-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Name</th>
                <th scope="col">Actions</th>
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
                    <button type="button" onClick={() => setSelected(guitar)}>
                      Delete {guitar.name}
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
        <DeleteDialog guitar={selected} close={() => setSelected(null)} />
      )}
    </>
  );
}
export function ServerError() {
  const error = useSyncExternalStore(
    subscribeServerDiagnostics,
    getServerDiagnostic,
  );
  return (
    <>
      <h1>Internal Server Error</h1>
      {error ? (
        <>
          <h2>Server Side Error: {error.message}</h2>
          <p>
            HTTP {error.statusCode}. Inspect the failed network request and
            reproduce it against the API.
          </p>
          <h3>Stack trace</h3>
          <pre className="server-diagnostic">
            {error.details ?? 'No stack trace was supplied by the server.'}
          </pre>
        </>
      ) : (
        <p>
          No diagnostic is available in this tab. Reproduce the failing request
          to load its details.
        </p>
      )}
    </>
  );
}
