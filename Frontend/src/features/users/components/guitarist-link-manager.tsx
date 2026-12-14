import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { readableDate } from '@/utils/dates';

import {
  getGuitaristLinkRequestsQueryOptions,
  getGuitaristLinkUsersQueryOptions,
  getGuitaristTargetsQueryOptions,
} from '../api/get-guitarist-links';
import { useManageGuitaristLink } from '../api/manage-guitarist-link';

const searchSchema = z.object({ username: z.string().max(100) });

export function GuitaristLinkManager() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<{
    id: number;
    username: string;
  } | null>(null);
  const users = useQuery(getGuitaristLinkUsersQueryOptions(search, page));
  const change = useManageGuitaristLink();
  const form = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: { username: '' },
  });
  return (
    <>
      <h1>Guitarist links</h1>
      <p>
        Link one account to one Guitarist. The account owner controls public
        display in Settings.
      </p>
      <form
        onSubmit={(event) =>
          void form.handleSubmit((input) => {
            setSearch(input.username);
            setPage(1);
          })(event)
        }
      >
        <label>
          Username <input {...form.register('username')} />
        </label>
        <button className={actions.secondary} type="submit">
          Search users
        </button>
      </form>
      {users.isError && (
        <ErrorPanel error={users.error} retry={() => void users.refetch()} />
      )}
      <ul>
        {users.data?.items.map((user) => (
          <li key={user.id}>
            {user.username ?? `User #${user.id}`} ·{' '}
            {user.guitaristId !== null ? (
              <>
                <Link to={`/guitarists/${user.guitaristId}`}>
                  {user.guitaristName}
                </Link>{' '}
                <button
                  className={actions.secondary}
                  type="button"
                  disabled={change.isPending}
                  aria-label={`Unlink ${user.username ?? user.id}`}
                  onClick={() => {
                    if (user.guitaristId !== null)
                      change.mutate({
                        action: 'remove',
                        userId: user.id,
                        guitaristId: user.guitaristId,
                      });
                  }}
                >
                  Unlink account
                </button>
              </>
            ) : (
              <button
                className={actions.secondary}
                type="button"
                onClick={() =>
                  setSelectedUser({
                    id: user.id,
                    username: user.username ?? `User #${user.id}`,
                  })
                }
              >
                Link Guitarist to {user.username ?? `user ${user.id}`}
              </button>
            )}
          </li>
        ))}
      </ul>
      {users.data?.items.length === 0 && <p>No users found.</p>}
      {users.data && (
        <PaginationControls
          page={page}
          pageSize={20}
          pagination={users.data.pagination}
          loading={users.isFetching}
          onPage={setPage}
        />
      )}
      {selectedUser && (
        <AssignLink
          key={selectedUser.id}
          user={selectedUser}
          close={() => setSelectedUser(null)}
        />
      )}
      {change.isError && <ErrorPanel error={change.error} />}
      <LinkRequests />
    </>
  );
}

const assignmentSchema = z.object({
  guitaristId: z.number().int().positive('Select a Guitarist.'),
});
function AssignLink({
  user,
  close,
}: {
  user: { id: number; username: string };
  close: () => void;
}) {
  const [target, setTarget] = useState<LookupOption | null>(null);
  const [search, setSearch] = useState<string | null>(null);
  const targets = useQuery(getGuitaristTargetsQueryOptions(search));
  const form = useForm({
    resolver: zodResolver(assignmentSchema),
    defaultValues: { guitaristId: 0 },
  });
  const update = useManageGuitaristLink();
  return (
    <form
      onSubmit={(event) =>
        void form.handleSubmit((input) =>
          update.mutate(
            {
              action: 'assign',
              userId: user.id,
              guitaristId: input.guitaristId,
            },
            { onSuccess: close },
          ),
        )(event)
      }
    >
      <h2>Link Guitarist to {user.username}</h2>
      <EntityLookup
        label="Guitarist"
        plural="guitarists"
        selected={target}
        query={search}
        onSearch={setSearch}
        results={targets.data}
        pending={targets.isFetching}
        error={targets.error}
        disabled={update.isPending}
        fieldError={form.formState.errors.guitaristId?.message}
        onSelect={(value) => {
          setTarget(value);
          form.setValue('guitaristId', value?.id ?? 0, {
            shouldValidate: true,
          });
          setSearch(null);
        }}
      />
      <button
        className={actions.primary}
        type="submit"
        disabled={update.isPending}
      >
        Link account
      </button>{' '}
      <button className={actions.secondary} type="button" onClick={close}>
        Cancel
      </button>
      {update.isError && <ErrorPanel error={update.error} />}
    </form>
  );
}

function LinkRequests() {
  const [page, setPage] = useState(1);
  const requests = useQuery(getGuitaristLinkRequestsQueryOptions(page));
  const review = useManageGuitaristLink();
  return (
    <section>
      <h2>Pending link requests</h2>
      {requests.isError && (
        <ErrorPanel
          error={requests.error}
          retry={() => void requests.refetch()}
        />
      )}
      <ul>
        {requests.data?.items.map((request) => (
          <li key={request.id}>
            {request.username ?? `User #${request.userId}`} ·{' '}
            <Link to={`/guitarists/${request.guitaristId}`}>
              {request.guitaristName}
            </Link>
            {' · '}
            {readableDate(request.createdAt)}
            <p>{request.proof}</p>
            <button
              className={actions.primary}
              type="button"
              disabled={review.isPending}
              aria-label={`Approve link request ${request.id}`}
              onClick={() =>
                review.mutate({
                  action: 'review',
                  id: request.id,
                  approve: true,
                  rowVersion: request.rowVersion,
                })
              }
            >
              Approve
            </button>{' '}
            <button
              className={actions.secondary}
              type="button"
              disabled={review.isPending}
              aria-label={`Reject link request ${request.id}`}
              onClick={() =>
                review.mutate({
                  action: 'review',
                  id: request.id,
                  approve: false,
                  rowVersion: request.rowVersion,
                })
              }
            >
              Reject
            </button>
          </li>
        ))}
      </ul>
      {requests.data?.items.length === 0 && <p>No pending link requests.</p>}
      {requests.data && (
        <PaginationControls
          page={page}
          pageSize={20}
          pagination={requests.data.pagination}
          loading={requests.isFetching || review.isPending}
          onPage={setPage}
        />
      )}
      {review.isError && (
        <ErrorPanel
          error={review.error}
          retry={() => void requests.refetch()}
        />
      )}
    </section>
  );
}
