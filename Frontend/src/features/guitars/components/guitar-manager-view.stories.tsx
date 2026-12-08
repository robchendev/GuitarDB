import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DeleteEntityDialogView } from '@/components/entities/delete-entity-dialog-view';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { guitarMaterials } from '@/testing/fixtures';

import { guitarFieldLabels } from '../constants/field-labels';
import type { Guitar } from '../types/guitar';

import { EntityDirectoryView } from '@/components/entities/entity-directory-view';
import { guitarDefinition } from './guitar-definition';

type Props = {
  state: 'ready' | 'loading' | 'empty' | 'error';
  dialog: 'closed' | 'ready' | 'busy' | 'error';
  longContent: boolean;
};

function ManagerPreview({ state, dialog, longContent }: Props) {
  const guitars: Guitar[] = Array.from({ length: 12 }, (_, i) => ({
    ...guitarMaterials,
    id: i + 1,
    name:
      longContent && i === 0
        ? 'CustomShopOrchestraModelLimitedEditionNaturalFinishWithExtendedScaleLengthAndCustomElectronics'
        : `Workshop guitar ${i + 1}`,
    description: null,
    brand: null,
    luthier: null,
    country: null,
    guitarType: null,
    guitarBodyShape: null,
    guitarBracingType: null,
    numberOfStrings: null,
    numberOfFrets: null,
    scaleLength: null,
    isLeftHanded: null,
    weightGrams: null,
  }));
  const [selected, setSelected] = useState<Guitar | null>(
    dialog === 'closed' ? null : (guitars[0] ?? null),
  );
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const matches =
    state === 'empty'
      ? []
      : guitars.filter((g) =>
          g.name.toLowerCase().includes(filter.toLowerCase()),
        );
  return (
    <>
      <EntityDirectoryView
        entity={guitarDefinition}
        emptyMessage="No guitars found for your search!"
        items={
          state === 'loading' || state === 'error'
            ? undefined
            : matches.slice((page - 1) * size, page * size)
        }
        search={
          <DirectorySearch
            label={guitarFieldLabels.name}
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
            <p role="status">Loading guitars...</p>
          ) : state === 'error' ? (
            <ErrorPanel
              error={new Error('Unable to load guitars.')}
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
          entity={guitarDefinition}
          record={selected}
          busy={dialog === 'busy'}
          error={
            dialog === 'error'
              ? new Error('Other entities reference this guitar.')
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
  title: 'Admin/Guitar manager',
  component: ManagerPreview,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: { state: 'ready', dialog: 'closed', longContent: false },
} satisfies Meta<typeof ManagerPreview>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const Loading: Story = { args: { state: 'loading' } };
export const Empty: Story = { args: { state: 'empty' } };
export const RequestError: Story = { name: 'Error', args: { state: 'error' } };
export const LongNames: Story = { args: { longContent: true } };
export const ConfirmDeletion: Story = {
  args: { dialog: 'ready', longContent: true },
};
export const Deleting: Story = { args: { dialog: 'busy' } };
export const DeleteError: Story = { args: { dialog: 'error' } };
