import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Link, MemoryRouter, NavLink } from 'react-router';
import { action } from 'storybook/actions';

import { ErrorPanel } from '@/components/errors/error-panel';

import tabs from '../tabs.module.css';

import { EntityDetails } from './entity-details';

type PreviewProps = {
  state: 'loaded' | 'unassigned' | 'loading' | 'error' | 'not-found';
  longContent: boolean;
  showNotes?: boolean;
};

export function DetailsPreview({
  state,
  longContent,
  showNotes = true,
}: PreviewProps) {
  const [destination, setDestination] = useState<string>();
  const directory = '/guitars?p=2&s=5&n=Acoustic';
  const name = longContent
    ? 'CustomShopOrchestraModelLimitedEditionNaturalFinishWithExtendedScaleLengthAndCustomElectronics'
    : 'Stage Acoustic';
  const loaded = state === 'loaded' || state === 'unassigned';
  const previewDestination = (path: string) => {
    setDestination(path);
    action('Navigation requested (preview only)')(path);
  };
  return (
    <>
      <EntityDetails
        title={
          state === 'not-found' ? 'Guitar Not Found' : loaded ? name : undefined
        }
        navigation={
          state === 'not-found' ? (
            <Link
              to={directory}
              onClick={(event) => {
                event.preventDefault();
                previewDestination(directory);
              }}
            >
              All Guitars
            </Link>
          ) : (
            <nav className={tabs.tabs} aria-label="Guitar">
              {(
                [
                  [directory, 'All Guitars'],
                  ['/guitars/24', 'Details'],
                  ['/guitars/24/edit', 'Edit'],
                  ['/guitars/24/revisions', 'History'],
                ] as const
              ).map(([to, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  onClick={(event) => {
                    event.preventDefault();
                    previewDestination(to);
                  }}
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          )
        }
        feedback={
          state === 'loading' ? (
            <p role="status">Loading guitar...</p>
          ) : state === 'error' ? (
            <ErrorPanel
              error={
                new Error(
                  'Unable to reach GuitarDB. Check your connection and try again.',
                )
              }
              retry={action('Retry requested (fixed error-state preview only)')}
            />
          ) : undefined
        }
        metadata={
          loaded && (
            <>
              <dt>ID</dt>
              <dd>24</dd>
              <dt>Name</dt>
              <dd>{name}</dd>
              <dt>Luthier</dt>
              <dd>
                {state === 'unassigned'
                  ? '\u2014'
                  : longContent
                    ? 'IndependentWorkshopWithAnExtendedUnbrokenName'
                    : 'River Workshop'}
              </dd>
            </>
          )
        }
        sections={
          loaded
            ? [
                {
                  title: 'Specifications',
                  metadata: (
                    <>
                      <dt>Number of strings</dt>
                      <dd>{state === 'unassigned' ? '\u2014' : 6}</dd>
                      <dt>Scale length (mm)</dt>
                      <dd>{state === 'unassigned' ? '\u2014' : 647.7}</dd>
                    </>
                  ),
                },
              ]
            : undefined
        }
      >
        {loaded && (
          <>
            <h2>Description</h2>
            {state === 'unassigned' ? (
              <p>{'\u2014'}</p>
            ) : (
              <>
                <p>
                  A stage acoustic with a spruce top, a cutaway body and onboard
                  electronics.
                </p>
                <p>
                  The satin-finished neck and cutaway body provide access to the
                  upper frets.
                </p>
                {longContent && (
                  <p>
                    DocumentationReferenceWithAnExtendedUnbrokenIdentifierForCheckingNarrowLayoutsAndTextWrapping
                  </p>
                )}
              </>
            )}
          </>
        )}
      </EntityDetails>
      {showNotes && (
        <p style={{ marginTop: 16 }}>
          Sample data; fixed loading/error states. Links and retries log actions
          without navigation or API requests.
        </p>
      )}
      <p aria-live="polite" style={{ overflowWrap: 'anywhere' }}>
        {destination && (
          <>
            Link preview (no navigation): <code>{destination}</code>
          </>
        )}
      </p>
    </>
  );
}

const meta = {
  excludeStories: ['DetailsPreview'],
  title: 'Details/Entity Details',
  parameters: { layout: 'padded' },
  args: { state: 'loaded', longContent: false },
  argTypes: {
    state: {
      control: 'select',
      options: ['loaded', 'unassigned', 'loading', 'error', 'not-found'],
    },
  },
  render: function EntityDetailsPreview(args) {
    return (
      <MemoryRouter initialEntries={['/guitars/24']}>
        <DetailsPreview {...args} />
      </MemoryRouter>
    );
  },
} satisfies Meta<PreviewProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {};
export const Unassigned: Story = { args: { state: 'unassigned' } };
export const Loading: Story = { args: { state: 'loading' } };
export const RequestError: Story = { args: { state: 'error' } };
export const NotFound: Story = { args: { state: 'not-found' } };
export const MobileLongContent: Story = {
  args: { longContent: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
