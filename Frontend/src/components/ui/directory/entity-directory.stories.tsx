import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Link, MemoryRouter, useLocation } from 'react-router';
import { action } from 'storybook/actions';

import { ErrorPanel } from '@/components/errors/error-panel';
import { usePagination } from '@/hooks/use-pagination';

import { DirectorySearch } from '../form/directory-search';
import table from '../table/table.module.css';

import { EntityDirectory } from './entity-directory';

const brand = { id: 1, name: 'Northwood' };
const luthier = { id: 3, name: 'River Workshop' };
export const sampleRows = [
  { id: 24, name: 'Stage Acoustic', brand, luthier },
  { id: 23, name: 'Archtop Acoustic', brand, luthier: null },
  { id: 22, name: 'Headless Electric', brand: null, luthier },
  { id: 20, name: 'Electric Baritone', brand: null, luthier: null },
  { id: 19, name: 'Eight String', brand, luthier },
  { id: 18, name: 'Seven String', brand, luthier: null },
  { id: 17, name: 'Hollowbody Jazz', brand: null, luthier },
  { id: 16, name: 'Semi Hollow', brand, luthier: null },
  {
    id: 15,
    name: 'Limited Edition Orchestra Model with Solid Spruce Top and Rosewood Back and Sides',
    brand,
    luthier,
  },
  {
    id: 14,
    name: 'CustomShopOrchestraModelLimitedEditionNaturalFinishWithExtendedScaleLengthAndCustomElectronics',
    brand: null,
    luthier,
  },
  { id: 13, name: 'Resonator', brand: null, luthier: null },
  { id: 12, name: 'Twelve String', brand, luthier },
];

type WorkbenchProps = {
  initialPage: number;
  initialQuery: string;
  state: 'loaded' | 'loading' | 'error';
  canCreate: boolean;
};

export function DirectoryPreview({
  state,
  canCreate,
  showNotes = true,
}: Pick<WorkbenchProps, 'state' | 'canCreate'> & { showNotes?: boolean }) {
  const pagination = usePagination();
  const location = useLocation();
  const [destination, setDestination] = useState<string>();
  const previewDestination = (path: string) => {
    setDestination(path);
    action('Navigation requested (preview only)')(path);
  };
  const query = pagination.search.get('n') ?? '';
  const filtered = sampleRows.filter((item) =>
    item.name.toLowerCase().includes(query.toLowerCase()),
  );
  const start = (pagination.page - 1) * pagination.pageSize;
  const items = filtered.slice(start, start + pagination.pageSize);
  const failed = state === 'error';
  return (
    <>
      <EntityDirectory
        title="Guitars"
        action={
          canCreate && (
            <button
              type="button"
              onClick={() => previewDestination('/guitars/create')}
            >
              Add Guitar
            </button>
          )
        }
        search={
          <DirectorySearch
            key={location.search}
            label="Name"
            initial={query}
            maxLength={100}
            variant="directory"
            onSearch={(value) => pagination.setFilter('n', value)}
          />
        }
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={
          failed
            ? undefined
            : {
                currentPage: pagination.page,
                itemsPerPage: pagination.pageSize,
                totalItems: filtered.length,
                totalPages: Math.ceil(filtered.length / pagination.pageSize),
              }
        }
        loading={state === 'loading'}
        onPage={pagination.setPage}
        feedback={
          failed ? (
            <ErrorPanel
              error={
                new Error(
                  'Unable to reach GuitarDB. Check your connection and try again.',
                )
              }
              retry={action(
                'Retry requested (visual error-state preview only)',
              )}
            />
          ) : state === 'loading' ? (
            <p role="status">Loading guitars...</p>
          ) : undefined
        }
        itemCount={failed ? undefined : items.length}
        emptyMessage={
          query ? 'No guitars found for your search!' : 'No guitars found.'
        }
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
        {items.map((item) => (
          <tr key={item.id}>
            <td>
              <Link
                to={`/guitars/${item.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  previewDestination(`/guitars/${item.id}`);
                }}
              >
                {item.name}
              </Link>
            </td>
            <td>{item.brand?.name ?? '\u2014'}</td>
            <td>{item.luthier?.name ?? '\u2014'}</td>
          </tr>
        ))}
      </EntityDirectory>
      {showNotes && (
        <>
          <p style={{ marginTop: 16 }}>
            Local sample rows only. Search and paging update this preview.
            Loading and errors are fixed visual states. Link actions show their
            destination below without navigating; no account or API requests are
            made.
            {failed &&
              ' Try again records a Storybook action; it does not simulate an API recovery.'}
          </p>
          <p style={{ overflowWrap: 'anywhere' }}>
            Preview route: <code>{location.pathname + location.search}</code>
          </p>
          <p aria-live="polite" style={{ overflowWrap: 'anywhere' }}>
            {destination && (
              <>
                Link preview (no navigation): <code>{destination}</code>
              </>
            )}
          </p>
        </>
      )}
    </>
  );
}

const meta = {
  excludeStories: ['sampleRows', 'DirectoryPreview'],
  title: 'Directories/Entity Directory',
  parameters: { layout: 'padded' },
  args: {
    initialPage: 1,
    initialQuery: '',
    state: 'loaded',
    canCreate: true,
  },
  argTypes: {
    state: { control: 'select', options: ['loaded', 'loading', 'error'] },
  },
  render: function EntityDirectoryWorkbench(args) {
    const search = new URLSearchParams({
      p: String(args.initialPage),
      s: '5',
    });
    if (args.initialQuery) search.set('n', args.initialQuery);
    return (
      <MemoryRouter
        key={`${args.initialPage}-${args.initialQuery}`}
        initialEntries={[`/guitars?${search}`]}
      >
        <DirectoryPreview state={args.state} canCreate={args.canCreate} />
      </MemoryRouter>
    );
  },
} satisfies Meta<WorkbenchProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {};
export const LastPage: Story = { args: { initialPage: 3 } };
export const Empty: Story = { args: { initialQuery: 'No matching guitar' } };
export const Loading: Story = { args: { state: 'loading' } };
export const RequestError: Story = { args: { state: 'error' } };
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
export const MobileLongNames: Story = {
  args: { initialPage: 2 },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
