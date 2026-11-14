import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { Link, MemoryRouter, useLocation } from 'react-router';
import { action } from 'storybook/actions';

import { ErrorPanel } from '@/components/errors/error-panel';
import { AppNavigation } from '@/components/layout/app-navigation';
import { DetailsPreview } from '@/components/ui/details/entity-details.stories';
import { Modal } from '@/components/ui/dialog/modal';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { sampleRows } from '@/components/ui/directory/entity-directory.stories';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import actions from '@/components/ui/actions.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { AuthPreview } from '@/features/auth/components/auth-form-view.stories';
import { GuitarFormPreview } from '@/features/guitars/components/guitar-form-view.stories';
import { usePagination } from '@/hooks/use-pagination';
import { beginRequest } from '@/stores/loading';

import styles from './community-design.module.css';

type Props = {
  appearance: 'proposal' | 'baseline';
  scene:
    | 'directory'
    | 'detail'
    | 'editor'
    | 'sign-in'
    | 'registration'
    | 'feedback'
    | 'pagination';
  validation: boolean;
  longContent: boolean;
  requestError: boolean;
};

function DirectoryScene() {
  const pagination = usePagination();
  const location = useLocation();
  const name = pagination.search.get('n') ?? '';
  const rows = sampleRows.filter((row) =>
    row.name.toLowerCase().includes(name.toLowerCase()),
  );
  const start = (pagination.page - 1) * pagination.pageSize;
  const items = rows.slice(start, start + pagination.pageSize);
  return (
    <EntityDirectory
      title="Guitars"
      action={
        <button
          type="button"
          onClick={() => {
            action('Navigate')('/guitars/create');
          }}
        >
          Add Guitar
        </button>
      }
      search={
        <DirectorySearch
          key={location.search}
          label="Name"
          initial={name}
          maxLength={100}
          variant="directory"
          onSearch={(value) => pagination.setFilter('n', value)}
        />
      }
      page={pagination.page}
      pageSize={pagination.pageSize}
      pagination={{
        currentPage: pagination.page,
        itemsPerPage: pagination.pageSize,
        totalItems: rows.length,
        totalPages: Math.ceil(rows.length / pagination.pageSize),
      }}
      loading={false}
      onPage={pagination.setPage}
      itemCount={items.length}
      emptyMessage="No guitars found."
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
      {items.map((row) => (
        <tr key={row.id}>
          <td>
            <Link
              to={`/guitars/${row.id}`}
              onClick={(event) => {
                event.preventDefault();
                action('Navigate')(`/guitars/${row.id}`);
              }}
            >
              {row.name}
            </Link>
          </td>
          <td>{row.brand?.name ?? '\u2014'}</td>
          <td>{row.luthier?.name ?? '\u2014'}</td>
        </tr>
      ))}
    </EntityDirectory>
  );
}

function PaginationScene() {
  const [page, setPage] = useState(25);
  const [pageSize, setPageSize] = useState(20);
  return (
    <PaginationControls
      page={page}
      pageSize={pageSize}
      pagination={{
        currentPage: page,
        itemsPerPage: pageSize,
        totalItems: 1000,
        totalPages: Math.ceil(1000 / pageSize),
      }}
      loading={false}
      onPage={setPage}
      onPageSize={(value) => {
        setPageSize(value);
        setPage(1);
      }}
    />
  );
}

function CommunityPreview({
  appearance,
  scene,
  validation,
  longContent,
  requestError,
}: Props) {
  const [opened, setOpened] = useState(false);
  const auth = scene === 'sign-in' || scene === 'registration';
  const feedbackPanel = (
    <ErrorPanel
      error={
        new Error(
          'Unable to reach GuitarDB. Check your connection and try again.',
        )
      }
    />
  );
  useEffect(() => {
    if (scene === 'feedback') return beginRequest();
  }, [scene]);
  return (
    <div
      className={`${styles.preview} ${appearance === 'proposal' ? styles.proposal : ''}`}
    >
      {!auth && (
        <MemoryRouter initialEntries={['/guitars']}>
          <AppNavigation
            username="guitar-contributor"
            isAdmin={false}
            onSignOut={action('Sign out requested')}
          />
        </MemoryRouter>
      )}
      <LoadingIndicator />
      {auth ? (
        <AuthPreview
          mode={scene === 'registration' ? 'register' : 'login'}
          state={requestError ? 'error' : validation ? 'validation' : 'ready'}
        />
      ) : (
        <main id="main-content" tabIndex={-1} className={styles.page}>
          {scene === 'directory' && (
            <MemoryRouter
              initialEntries={[`/guitars?p=1&s=${longContent ? 5 : 20}`]}
            >
              <DirectoryScene />
            </MemoryRouter>
          )}
          {scene === 'detail' && (
            <MemoryRouter initialEntries={['/guitars/24']}>
              <DetailsPreview
                state="loaded"
                longContent={longContent}
                showNotes={false}
              />
            </MemoryRouter>
          )}
          {scene === 'editor' && (
            <GuitarFormPreview
              mode="edit"
              state={
                requestError
                  ? 'server-error'
                  : validation
                    ? 'validation'
                    : 'ready'
              }
              lookupState="interactive"
              longContent={longContent}
            />
          )}
          {scene === 'pagination' && <PaginationScene />}
          {scene === 'feedback' && (
            <div className={styles.feedback}>
              <EntityDirectory
                title="Guitars"
                search={
                  <DirectorySearch
                    label="Name"
                    initial=""
                    maxLength={100}
                    variant="directory"
                    onSearch={() => undefined}
                  />
                }
                page={1}
                pageSize={20}
                pagination={undefined}
                loading={false}
                onPage={() => undefined}
                feedback={appearance === 'baseline' ? feedbackPanel : undefined}
                itemCount={undefined}
                emptyMessage="No guitars found."
                headings={null}
              >
                {null}
              </EntityDirectory>
              {appearance === 'proposal' && feedbackPanel}
              <button
                className={actions.secondary}
                type="button"
                onClick={() => setOpened(true)}
              >
                Open dialog
              </button>
            </div>
          )}
          {opened && (
            <Modal
              title="Confirm action"
              busy={false}
              onClose={() => setOpened(false)}
            >
              <p>Review the action before continuing.</p>
            </Modal>
          )}
        </main>
      )}
    </div>
  );
}

const meta = {
  title: 'Proposal/Community Reference',
  parameters: { layout: 'fullscreen' },
  args: {
    appearance: 'proposal',
    scene: 'directory',
    validation: false,
    longContent: false,
    requestError: false,
  },
  argTypes: {
    appearance: { control: 'radio', options: ['proposal', 'baseline'] },
    scene: {
      control: 'select',
      options: [
        'directory',
        'detail',
        'editor',
        'sign-in',
        'registration',
        'feedback',
        'pagination',
      ],
    },
  },
  render: (args) => (
    <CommunityPreview
      key={`${args.scene}-${args.validation}-${args.longContent}`}
      {...args}
    />
  ),
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Directory: Story = {};
export const Detail: Story = { args: { scene: 'detail' } };
export const Editor: Story = { args: { scene: 'editor' } };
export const SignIn: Story = { args: { scene: 'sign-in' } };
export const Registration: Story = { args: { scene: 'registration' } };
export const Validation: Story = {
  args: { scene: 'editor', validation: true },
};
export const AccountValidation: Story = {
  args: { scene: 'registration', validation: true },
};
export const Feedback: Story = { args: { scene: 'feedback' } };
export const Pagination: Story = { args: { scene: 'pagination' } };
export const SignInError: Story = {
  args: { scene: 'sign-in', requestError: true },
};
export const RegistrationError: Story = {
  args: { scene: 'registration', requestError: true },
};
