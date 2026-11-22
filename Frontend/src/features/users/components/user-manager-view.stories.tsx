import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { action } from 'storybook/actions';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';

import type { AdminUser } from '../types/roles';
import { rolesSchema } from '../types/roles';

import { RoleDialogView } from './role-dialog-view';
import { UserManagerView } from './user-manager-view';

type Props = {
  state: 'ready' | 'loading' | 'empty' | 'error';
  dialog:
    | 'closed'
    | 'ready'
    | 'self'
    | 'busy'
    | 'error'
    | 'unsupported'
    | 'missing-username';
};

function ManagerPreview({ state, dialog }: Props) {
  const members: AdminUser[] = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    concurrencyStamp: `member-${i + 1}-stamp`,
    username:
      i === 0 ? 'TwentyCharacterName42' : i === 1 ? null : `member-${i + 1}`,
    roles: i === 0 ? ['Admin', 'Moderator'] : i % 2 ? [] : ['Moderator'],
  }));
  const sample = members[0];
  if (sample && dialog === 'unsupported') sample.roles = ['Owner'];
  if (sample && dialog === 'missing-username') sample.username = null;
  const [selected, setSelected] = useState<AdminUser | null>(
    dialog === 'closed' ? null : (sample ?? null),
  );
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const initial = rolesSchema.safeParse(selected?.roles);
  const { register, reset, handleSubmit } = useForm({
    defaultValues: { roles: initial.success ? initial.data : [] },
  });
  const matches =
    state === 'empty'
      ? []
      : members.filter(
          (m) =>
            !filter || m.username?.toLowerCase().includes(filter.toLowerCase()),
        );
  return (
    <>
      <UserManagerView
        editingEnabled
        members={
          state === 'loading' || state === 'error'
            ? undefined
            : matches.slice((page - 1) * size, page * size)
        }
        search={
          <DirectorySearch
            label="Username"
            initial={filter}
            maxLength={20}
            variant="directory"
            onSearch={(value) => {
              setFilter(value);
              setPage(1);
              setSize(20);
            }}
          />
        }
        feedback={
          state === 'loading' ? (
            <p role="status">Loading users...</p>
          ) : state === 'error' ? (
            <ErrorPanel
              error={new Error('Unable to load users.')}
              retry={action('Retry requested')}
            />
          ) : null
        }
        page={page}
        pageSize={size}
        pagination={
          state === 'loading' || state === 'error'
            ? undefined
            : {
                currentPage: page,
                itemsPerPage: size,
                totalItems: matches.length,
                totalPages: Math.ceil(matches.length / size),
              }
        }
        loading={state === 'loading'}
        onPage={setPage}
        onPageSize={(value) => {
          setSize(value);
          setPage(1);
        }}
        onSelect={(member) => {
          const roles = rolesSchema.parse(member.roles);
          reset({ roles });
          setSelected(member);
        }}
      />
      {selected && (
        <RoleDialogView
          member={selected}
          busy={dialog === 'busy'}
          self={dialog === 'self'}
          supported={initial.success}
          register={register}
          submit={(event) => {
            void handleSubmit((values) => {
              action('Roles requested')(values.roles);
            })(event);
          }}
          close={() => setSelected(null)}
          roleError={undefined}
          error={
            dialog === 'error'
              ? new Error('Failed to add to roles.')
              : undefined
          }
        />
      )}
    </>
  );
}

const meta = {
  title: 'Admin/User manager',
  component: ManagerPreview,
  args: { state: 'ready', dialog: 'closed' },
} satisfies Meta<typeof ManagerPreview>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const Loading: Story = { args: { state: 'loading' } };
export const Empty: Story = { args: { state: 'empty' } };
export const RequestError: Story = { name: 'Error', args: { state: 'error' } };
export const EditRoles: Story = { args: { dialog: 'ready' } };
export const OwnRoles: Story = { args: { dialog: 'self' } };
export const Saving: Story = { args: { dialog: 'busy' } };
export const SaveError: Story = { args: { dialog: 'error' } };
export const UnsupportedRoles: Story = { args: { dialog: 'unsupported' } };
export const MissingUsername: Story = { args: { dialog: 'missing-username' } };
