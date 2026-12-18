import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { guitarMaterials } from '@/testing/fixtures';

import type { GuitarRevision } from '../types/revisions';
import { EntityRevisionView } from '@/components/entities/entity-revision-view';

import { guitarDefinition } from './guitar-definition';

const initial: GuitarRevision = {
  ...guitarMaterials,
  id: 11,
  guitarId: null,
  name: 'Stage Acoustic',
  brand: { id: 1, name: 'Northwood Instruments' },
  description:
    'A steel-string acoustic with a spruce top and a cutaway body.\n\nThe satin-finished neck provides access to the upper frets.',
  luthier: { id: 1, name: 'River Workshop' },
  country: { id: 'US', name: 'United States' },
  guitarType: null,
  guitarBodyShape: null,
  guitarBracingType: null,
  numberOfStrings: null,
  numberOfFrets: null,
  scaleLength: null,
  isLeftHanded: null,
  weightGrams: null,
  version: null,
  status: 'Draft',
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
  numberOfStrings: 6,
  numberOfFrets: 20,
  scaleLength: 647.7,
  isLeftHanded: false,
  weightGrams: 1900,
  comment: 'Original guitar description',
  updatedBy: 'revision-reviewer',
  updatedById: 2,
  updatedAt: '2026-11-01T12:30:00Z',
};
const newer: GuitarRevision = {
  ...initial,
  guitarId: 7,
  parentRevisionId: 10,
  numberOfStrings: 12,
  numberOfFrets: 21,
  scaleLength: 632.46,
  isLeftHanded: true,
  weightGrams: 2100,
  comment:
    'Clarify the model name and cutaway body. Source: 2024 maker catalog, p. 12.',
};

const meta = {
  title: 'Guitars/Revision',
  component: EntityRevisionView<GuitarRevision>,
  args: {
    snapshot: initial,
    older: undefined,
    newer: initial,
    compared: false,
    changes: undefined,
    editable: true,
    ready: true,
    entity: guitarDefinition,
    entityId: null,
    entityName: initial.name,
  },
  render: (args) => (
    <MemoryRouter initialEntries={['/guitars/new/revisions/11']}>
      <EntityRevisionView {...args} />
    </MemoryRouter>
  ),
} satisfies Meta<typeof EntityRevisionView<GuitarRevision>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InitialProposal: Story = {};
export const Comparison: Story = {
  args: {
    snapshot: newer,
    entityId: 7,
    entityName: older.name,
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
      numberOfStrings: {
        old: older.numberOfStrings,
        new: newer.numberOfStrings,
      },
      numberOfFrets: { old: older.numberOfFrets, new: newer.numberOfFrets },
      scaleLength: { old: older.scaleLength, new: newer.scaleLength },
      isLeftHanded: { old: older.isLeftHanded, new: newer.isLeftHanded },
      weightGrams: { old: older.weightGrams, new: newer.weightGrams },
    },
  },
};
export const ReadOnly: Story = {
  args: { editable: false },
};
export const HistoricalRevision: Story = {
  args: {
    snapshot: older,
    entityId: 7,
    entityName: older.name,
    newer: older,
    editable: false,
    revertible: true,
  },
};
export const LoadingComparison: Story = {
  args: {
    compared: true,
    ready: false,
    feedback: <p role="status">Loading comparison...</p>,
  },
};
