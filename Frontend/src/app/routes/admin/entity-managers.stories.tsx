import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DeleteEntityDialogView } from '@/components/entities/delete-entity-dialog-view';
import { EntityDirectoryView } from '@/components/entities/entity-directory-view';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { brandDefinition } from '@/features/brands/components/brand-definition';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';
import type { EntityRecord } from '@/types/entities';

const definitions = {
  guitars: guitarDefinition,
  brands: brandDefinition,
  luthiers: luthierDefinition,
  guitarists: guitaristDefinition,
};

type Props = {
  entityType: keyof typeof definitions;
  state: 'ready' | 'loading' | 'empty' | 'error';
  dialog: 'closed' | 'ready' | 'busy' | 'error';
  longContent: boolean;
};

function ManagerPreview({ entityType, state, dialog, longContent }: Props) {
  const entity = definitions[entityType];
  const records: EntityRecord[] = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    name:
      longContent && i === 0
        ? 'CustomShopOrchestraModelLimitedEditionNaturalFinishWithExtendedScaleLengthAndCustomElectronics'
        : `Workshop ${entity.label.toLowerCase()} ${i + 1}`,
    description: null,
  }));
  const [selected, setSelected] = useState<EntityRecord | null>(
    dialog === 'closed' ? null : (records[0] ?? null),
  );
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const matches =
    state === 'empty'
      ? []
      : records.filter((g) =>
          g.name.toLowerCase().includes(filter.toLowerCase()),
        );
  return (
    <>
      <EntityDirectoryView
        entity={{ ...entity, directoryFields: [] }}
        emptyMessage={`No ${entityType} found for your search!`}
        items={
          state === 'loading' || state === 'error'
            ? undefined
            : matches.slice((page - 1) * size, page * size)
        }
        search={
          <DirectorySearch
            label={entity.fieldLabels.name}
            initial={filter}
            maxLength={100}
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
            <p role="status">Loading {entityType}...</p>
          ) : state === 'error' ? (
            <ErrorPanel
              error={new Error(`Unable to load ${entityType}.`)}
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
        onSelect={setSelected}
      />
      {selected && (
        <DeleteEntityDialogView
          entity={entity}
          record={selected}
          busy={dialog === 'busy'}
          error={
            dialog === 'error'
              ? new Error(
                  `Other entities reference this ${entity.label.toLowerCase()}.`,
                )
              : undefined
          }
          close={() => setSelected(null)}
          confirm={action('Delete requested')}
        />
      )}
    </>
  );
}

const meta = {
  title: 'Admin/Entity managers',
  component: ManagerPreview,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    entityType: 'guitars',
    state: 'ready',
    dialog: 'closed',
    longContent: false,
  },
} satisfies Meta<typeof ManagerPreview>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const Brands: Story = { args: { entityType: 'brands' } };
export const Luthiers: Story = { args: { entityType: 'luthiers' } };
export const Guitarists: Story = { args: { entityType: 'guitarists' } };
export const Loading: Story = { args: { state: 'loading' } };
export const Empty: Story = { args: { state: 'empty' } };
export const RequestError: Story = { name: 'Error', args: { state: 'error' } };
export const LongNames: Story = { args: { longContent: true } };
export const ConfirmDeletion: Story = {
  args: { dialog: 'ready', longContent: true },
};
export const ConfirmBrandDeletion: Story = {
  args: { entityType: 'brands', dialog: 'ready' },
};
export const ConfirmLuthierDeletion: Story = {
  args: { entityType: 'luthiers', dialog: 'ready' },
};
export const ConfirmGuitaristDeletion: Story = {
  args: { entityType: 'guitarists', dialog: 'ready' },
};
export const Deleting: Story = { args: { dialog: 'busy' } };
export const DeleteError: Story = { args: { dialog: 'error' } };
