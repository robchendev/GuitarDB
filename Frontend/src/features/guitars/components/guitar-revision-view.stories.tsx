import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';

import type { GuitarRevision } from '../types/revisions';

import { GuitarRevisionView } from './guitar-revision-view';

const initial: GuitarRevision = {
  id: 11,
  guitarId: null,
  name: 'Stage Acoustic',
  description:
    'A steel-string acoustic with a spruce top and a cutaway body.\n\nThe satin-finished neck provides access to the upper frets.',
  luthier: { id: 1, name: 'River Workshop' },
  country: { id: 'US', name: 'United States' },
  version: null,
  status: 'Pending',
  parentRevisionId: null,
  rowVersion: 42,
  comment: 'Initial revision',
  createdBy: 'guitar-contributor',
  createdById: 1,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: null,
  updatedBy: null,
  updatedById: null,
};

const older: GuitarRevision = {
  ...initial,
  id: 10,
  guitarId: 7,
  version: 1,
  status: 'Committed',
  name: 'Stage Model',
  description:
    'A steel-string acoustic with a spruce top.\n\nThe satin-finished neck provides access to the upper frets.',
  comment: 'Original catalog description',
};
const newer: GuitarRevision = {
  ...initial,
  guitarId: 7,
  parentRevisionId: 10,
  comment: 'Clarify the model name and cutaway body',
};

const meta = {
  title: 'Guitars/Revision',
  component: GuitarRevisionView,
  args: {
    snapshot: initial,
    older: undefined,
    newer: initial,
    compared: false,
    changes: undefined,
    editable: true,
    ready: true,
  },
  render: (args) => (
    <MemoryRouter initialEntries={['/guitars/new/revisions/11']}>
      <GuitarRevisionView {...args} />
    </MemoryRouter>
  ),
} satisfies Meta<typeof GuitarRevisionView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InitialProposal: Story = {};
export const Comparison: Story = {
  args: {
    snapshot: newer,
    older,
    newer,
    compared: true,
    changes: {
      id: { old: older.id, new: newer.id },
      version: { old: older.version, new: newer.version },
      createdAt: { old: older.createdAt, new: newer.createdAt },
      createdBy: { old: older.createdBy, new: newer.createdBy },
      comment: { old: older.comment, new: newer.comment },
      name: { old: older.name, new: newer.name },
      description: { old: older.description, new: newer.description },
    },
  },
};
export const ReadOnly: Story = {
  args: { editable: false },
};
export const LoadingComparison: Story = {
  args: {
    compared: true,
    ready: false,
    feedback: <p role="status">Loading comparison...</p>,
  },
};
