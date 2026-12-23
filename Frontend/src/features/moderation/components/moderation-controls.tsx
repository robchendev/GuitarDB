import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';

import {
  getAuditQueryOptions,
  getControlUsersQueryOptions,
  getSettingsQueryOptions,
  settingsSchema,
  userControlsSchema,
} from '../api/get-controls';
import {
  useUpdateSettings,
  useUpdateUserControls,
} from '../api/update-controls';

const searchSchema = z.object({ username: z.string().max(100) });

export function ModerationControls() {
  const [username, setUsername] = useState('');
  const [page, setPage] = useState(1);
  const users = useQuery(getControlUsersQueryOptions(username, page));
  const settings = useQuery(getSettingsQueryOptions());
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: { username: '' },
  });
  return (
    <>
      <h1>Moderation controls</h1>
      <h2>Emergency pauses</h2>
      {settings.data && (
        <PauseForm key={settings.data.rowVersion} initial={settings.data} />
      )}
      {settings.isError && (
        <ErrorPanel
          error={settings.error}
          retry={() => void settings.refetch()}
        />
      )}
      <h2>Account permissions</h2>
      <ul>
        <li>
          <strong>Entity editing:</strong> Allow publishing new entities and
          edits.
        </li>
        <li>
          <strong>Voting:</strong> Allow casting or changing votes.
        </li>
        <li>
          <strong>Review text:</strong> Allow posting or editing reviews.
        </li>
        <li>
          <strong>Forum:</strong> Allow starting forum threads or replying in
          the forum.
        </li>
        <li>
          <strong>Count votes in statistics:</strong> Include past and future
          votes in public statistics.
        </li>
      </ul>
      <form
        onSubmit={(event) =>
          void handleSubmit((value) => {
            setUsername(value.username);
            setPage(1);
          })(event)
        }
      >
        <label>
          Username <input {...register('username')} />
        </label>
        <button className={actions.secondary} type="submit">
          Search accounts
        </button>
      </form>
      {users.isFetching && <p role="status">Loading accounts...</p>}
      {users.isError && (
        <ErrorPanel error={users.error} retry={() => void users.refetch()} />
      )}
      {users.data?.items.map((user) => (
        <AccountControls
          key={`${user.id}-${user.concurrencyStamp}`}
          user={user}
        />
      ))}
      {users.data?.items.length === 0 && <p>No accounts found.</p>}
      {users.data && (
        <PaginationControls
          page={page}
          pageSize={20}
          pagination={users.data.pagination}
          loading={users.isFetching}
          onPage={setPage}
        />
      )}
      <Audit />
    </>
  );
}

function PauseForm({ initial }: { initial: z.infer<typeof settingsSchema> }) {
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: initial,
  });
  const update = useUpdateSettings();
  return (
    <form
      onSubmit={(event) =>
        void handleSubmit((input) => update.mutate(input))(event)
      }
    >
      <fieldset disabled={update.isPending}>
        <legend>Contributor submissions</legend>
        <label>
          <input type="checkbox" {...register('editingPaused')} /> Pause
          publishing new entities and edits
        </label>{' '}
        <label>
          <input type="checkbox" {...register('reviewsPaused')} /> Pause posting
          and editing reviews
        </label>
        <button className={actions.primary} type="submit">
          Save pauses
        </button>
      </fieldset>
      {update.isError && <ErrorPanel error={update.error} />}
    </form>
  );
}

const inputSchema = userControlsSchema.pick({
  canEdit: true,
  canVote: true,
  canReview: true,
  canPostInForum: true,
  countVotes: true,
  concurrencyStamp: true,
});
function AccountControls({
  user,
}: {
  user: z.infer<typeof userControlsSchema>;
}) {
  const { roles } = useAuth();
  const protectedAccount = user.isStaff && !roles.includes('Admin');
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(inputSchema),
    defaultValues: user,
  });
  const update = useUpdateUserControls(user.id);
  return (
    <form
      onSubmit={(event) =>
        void handleSubmit((input) => update.mutate(input))(event)
      }
    >
      <fieldset disabled={protectedAccount || update.isPending}>
        <legend>{user.username ?? `User #${user.id}`}</legend>
        <label>
          <input type="checkbox" {...register('canEdit')} /> Entity editing
        </label>{' '}
        <label>
          <input type="checkbox" {...register('canVote')} /> Voting
        </label>{' '}
        <label>
          <input type="checkbox" {...register('canReview')} /> Review text
        </label>{' '}
        <label>
          <input type="checkbox" {...register('canPostInForum')} /> Forum
        </label>{' '}
        <label>
          <input type="checkbox" {...register('countVotes')} /> Count votes in
          statistics
        </label>{' '}
        <button className={actions.secondary} type="submit">
          Save controls for {user.username ?? `user ${user.id}`}
        </button>
      </fieldset>
      {protectedAccount && (
        <p>Only admins can change controls for staff accounts.</p>
      )}
      {update.isError && <ErrorPanel error={update.error} />}
    </form>
  );
}

function Audit() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const result = useQuery({ ...getAuditQueryOptions(page), enabled: open });
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Moderation audit</summary>
      {result.isError && (
        <ErrorPanel error={result.error} retry={() => void result.refetch()} />
      )}
      <ul>
        {result.data?.items.map((item) => (
          <li key={item.id}>
            {readableDate(item.createdAt)} · {item.actor ?? 'Deleted account'} ·{' '}
            {item.action} · {item.targetType} #{item.targetId}
            <p>Before: {item.before}</p>
            <p>After: {item.after}</p>
          </li>
        ))}
      </ul>
      {result.data && (
        <PaginationControls
          page={page}
          pageSize={20}
          pagination={result.data.pagination}
          loading={result.isFetching}
          onPage={setPage}
        />
      )}
    </details>
  );
}
