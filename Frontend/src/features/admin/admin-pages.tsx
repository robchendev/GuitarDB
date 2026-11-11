import { useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { DirectorySearch } from '../../components/directory-search';
import { ErrorPanel } from '../../components/feedback';
import { Modal } from '../../components/modal';
import { PaginationControls } from '../../components/pagination-controls';
import {
  getServerDiagnostic,
  subscribeServerDiagnostics,
} from '../../lib/errors';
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
              toast.error('This user has no username and cannot be edited.');
              return;
            }
            mutation.mutate(
              { username: member.username, roles: values.roles },
              {
                onSuccess: () => {
                  close();
                  toast.success(`Roles modified for ${member.username}`);
                },
              },
            );
          })(event);
        }}
      >
        <fieldset disabled={mutation.isPending || !initial.success}>
          <legend className="sr-only">Active Roles</legend>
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
          Submit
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
        <div className="table-scroll">
          <table className="admin-table admin-users">
            <thead>
              <tr>
                {['ID', 'Username', 'Active Roles', ''].map((title) => (
                  <th
                    key={title}
                    scope="col"
                    aria-label={title ? undefined : 'Actions'}
                  >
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
                      aria-label={`Edit roles for ${member.username ?? `user ${member.id}`}`}
                      disabled={member.username === null}
                      onClick={() => setSelected(member)}
                    >
                      Edit Roles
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
        Are you sure you want to delete this Guitar? For every existing entity
        that references this guitar, their foreign key ID to the guitar will be
        set to NULL.
      </p>
      {mutation.isError && <ErrorPanel error={mutation.error} />}
      <p>TODO add a better cancel button</p>
      <div>
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() =>
            mutation.mutate(guitar.id, {
              onSuccess: () => {
                close();
                toast.success(`Guitar '${guitar.name}' deleted`);
              },
            })
          }
        >
          Submit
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
        <div className="table-scroll">
          <table className="admin-table admin-guitars">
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
      <h4>Internal Server Error</h4>
      {error ? (
        <>
          <h5>Server Side Error: {error.message}</h5>
          <ol>
            <li>Open chrome dev tools and check the failing network request</li>
            <li>Examine the URL of the failing request</li>
            <li>
              Reproduce the error in postman - if you can, then the frontend is
              not to blame
            </li>
          </ol>
          <p>
            Stack trace: Check the first two lines - this tells you exactly
            which line of code caused the problem
          </p>
          <code className="server-diagnostic">
            {error.details ?? 'No stack trace was supplied by the server.'}
          </code>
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
