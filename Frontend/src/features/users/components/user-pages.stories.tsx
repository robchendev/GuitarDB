import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { emptySoundProfile } from '@/lib/sound-profile/values';

import { getUserProfileQueryOptions } from '../api/get-user-profile';
import type { UserRevision } from '../types/revisions';
import type { Member } from '../types/user';

import { UserDirectoryView } from './user-directory-view';
import { StatusFilters, UserHistoryView } from './user-history-view';
import { UserProfile } from './user-profile';

type Props = {
  surface: 'directory' | 'profile' | 'contributions' | 'revisions';
  state: 'populated' | 'empty' | 'loading' | 'error';
};

const profileMember = {
  id: 3,
  username: 'long-member-name-123',
} satisfies Member;
const members: Member[] = [
  { id: 1, username: 'northwood' },
  { id: 2, username: 'acoustic-collector' },
  profileMember,
  { id: 4, username: 'stage-player' },
  { id: 5, username: 'workshop-notes' },
  { id: 6, username: 'entity-editor' },
  { id: 7, username: null },
];
const revisions: UserRevision[] = [
  {
    id: 31,
    comment:
      'Correct the description using the maker specification and retain the original revision context.',
    status: 'Draft',
    createdBy: 'northwood',
    createdAt: '2026-11-11T21:30:00Z',
    updatedAt: null,
    updatedBy: null,
    version: null,
    parentRevisionId: 30,
    rowVersion: 4,
    entityType: 'Guitar',
    entityName: 'Stage Acoustic with an extended guitar name',
    entityId: 7,
  },
  {
    id: 30,
    comment: 'Add the guitar entry.',
    status: 'Committed',
    createdBy: 'northwood',
    createdAt: '2026-11-10T20:00:00Z',
    updatedAt: null,
    updatedBy: null,
    version: 1,
    parentRevisionId: null,
    rowVersion: 3,
    entityType: 'Guitar',
    entityName: 'Stage Acoustic',
    entityId: 7,
  },
  {
    id: 29,
    comment: 'Guitar entry removed.',
    status: 'Committed',
    createdBy: 'northwood',
    createdAt: '2026-11-09T20:00:00Z',
    updatedAt: null,
    updatedBy: null,
    version: 1,
    parentRevisionId: null,
    rowVersion: 2,
    entityType: 'Guitar',
    entityName: 'Deleted guitar',
    entityId: null,
  },
  {
    id: 28,
    comment: 'A revision whose entity page is not available.',
    status: 'Draft',
    createdBy: 'northwood',
    createdAt: '2026-11-08T20:00:00Z',
    updatedAt: null,
    updatedBy: null,
    version: null,
    parentRevisionId: null,
    rowVersion: 1,
    entityType: 'Brand',
    entityName: 'Workshop',
    entityId: 3,
  },
];

function ProfilePreview() {
  const [client] = useState(() => {
    const queryClient = new QueryClient();
    const { queryKey } = getUserProfileQueryOptions(profileMember.username);
    queryClient.setQueryDefaults(queryKey, { enabled: false });
    queryClient.setQueryData(queryKey, {
      id: profileMember.id,
      createdAt: '2026-11-11T21:30:00Z',
      publishedEdits: 12,
      soundProfileVotes: 5,
      forumPosts: 3,
      reviews: 2,
      soundProfilePreference: { ...emptySoundProfile, tone: 3, sustain: 7 },
    });
    return queryClient;
  });

  return (
    <QueryClientProvider client={client}>
      <Routes>
        <Route element={<Outlet context={profileMember} />}>
          <Route path="*" element={<UserProfile />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}

function UserPagesPreview({ surface, state }: Props) {
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [applied, setApplied] = useState<
    Parameters<typeof StatusFilters>[0]['applied']
  >([]);
  const [destination, setDestination] = useState('');
  const pageSize = 5;
  const matchingMembers =
    state === 'empty'
      ? []
      : members.filter((member) =>
          (member.username ?? '').toLowerCase().includes(filter.toLowerCase()),
        );
  const matchingRevisions =
    state === 'empty'
      ? []
      : revisions.filter((revision) =>
          surface === 'contributions'
            ? revision.status === 'Committed'
            : !applied.length ||
              applied.includes(
                (
                  {
                    Draft: '1',
                    Committed: '4',
                  } as const
                )[revision.status],
              ),
        );
  const loading = state === 'loading';
  const available = state === 'populated' || state === 'empty';
  const total =
    surface === 'directory' ? matchingMembers.length : matchingRevisions.length;
  const pagination = {
    currentPage: page,
    itemsPerPage: pageSize,
    totalItems: total,
    totalPages: Math.ceil(total / pageSize),
  };
  const feedback = loading ? (
    <p role="status">
      Loading {surface === 'directory' ? 'users' : 'revisions'}...
    </p>
  ) : state === 'error' ? (
    <ErrorPanel error={new Error('Unable to load the requested records.')} />
  ) : null;
  return (
    <MemoryRouter>
      <div
        onClickCapture={(event) => {
          const anchor =
            event.target instanceof Element ? event.target.closest('a') : null;
          if (anchor) {
            event.preventDefault();
            setDestination(anchor.getAttribute('href') ?? '');
          }
        }}
      >
        {surface === 'directory' ? (
          <UserDirectoryView
            members={
              available
                ? matchingMembers.slice((page - 1) * pageSize, page * pageSize)
                : undefined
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
                }}
              />
            }
            feedback={feedback}
            page={page}
            pageSize={pageSize}
            pagination={available ? pagination : undefined}
            loading={loading}
            onPage={setPage}
          />
        ) : surface === 'profile' ? (
          <ProfilePreview />
        ) : (
          <UserHistoryView
            title={
              surface === 'contributions'
                ? 'Contribution History: northwood'
                : 'My Revisions for northwood'
            }
            filters={
              surface === 'revisions' ? (
                <StatusFilters
                  applied={applied}
                  apply={(values) => {
                    setApplied(values);
                    setPage(1);
                  }}
                />
              ) : null
            }
            feedback={feedback}
            items={available ? matchingRevisions : undefined}
            page={page}
            pageSize={pageSize}
            pagination={available ? pagination : undefined}
            loading={loading}
            onPage={setPage}
            contributions={surface === 'contributions'}
          />
        )}
        {destination && (
          <output aria-live="polite">Navigate: {destination}</output>
        )}
      </div>
    </MemoryRouter>
  );
}

const meta = {
  title: 'Users/User Pages',
  args: { surface: 'directory', state: 'populated' },
  argTypes: {
    surface: {
      control: 'select',
      options: ['directory', 'profile', 'contributions', 'revisions'],
    },
    state: {
      control: 'select',
      options: ['populated', 'empty', 'loading', 'error'],
    },
  },
  render: function UserPagesWorkbench(args) {
    return <UserPagesPreview key={`${args.surface}-${args.state}`} {...args} />;
  },
} satisfies Meta<Props>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Directory: Story = {};
export const Profile: Story = { args: { surface: 'profile' } };
export const Contributions: Story = { args: { surface: 'contributions' } };
export const Revisions: Story = { args: { surface: 'revisions' } };
export const Empty: Story = { args: { state: 'empty' } };
export const Loading: Story = { args: { state: 'loading' } };
export const RequestError: Story = { name: 'Error', args: { state: 'error' } };
