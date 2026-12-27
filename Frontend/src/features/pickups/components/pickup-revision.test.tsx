import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EntityRevisionView } from '@/components/entities/entity-revision-view';
import { renderRoute } from '@/testing/render';
import {
  PickupPowerRequirement,
  PickupSensingTechnology,
} from '@/types/pickup';

import { pickupDiffSchema, type PickupRevision } from '../types/pickup';

import { pickupDefinition } from './pickup-definition';

describe('pickup revision comparison', () => {
  it('shows an ordered technology change and its independent power classification using numeric API content', () => {
    const older: PickupRevision = {
      id: 11,
      pickupId: 7,
      name: 'Combined pickup',
      brand: null,
      description: null,
      sensingTechnologies: [
        PickupSensingTechnology.Piezo,
        PickupSensingTechnology.Microphone,
      ],
      magneticCoilConstruction: null,
      powerRequirement: null,
      comment: 'Specify the pickup',
      status: 'Committed',
      version: 1,
      parentRevisionId: null,
      rowVersion: 42,
      createdBy: null,
      createdById: null,
      createdAt: null,
      updatedBy: null,
      updatedById: null,
      updatedAt: null,
      isModerated: false,
    };
    const newer: PickupRevision = {
      ...older,
      id: 12,
      version: 2,
      parentRevisionId: older.id,
      sensingTechnologies: [
        PickupSensingTechnology.Microphone,
        PickupSensingTechnology.Piezo,
      ],
      powerRequirement: PickupPowerRequirement.Active,
    };
    const diff = pickupDiffSchema.parse({
      entityId: 7,
      rowVersion: newer.rowVersion,
      changes: {
        id: { old: older.id, new: newer.id },
        version: { old: older.version, new: newer.version },
        createdAt: { old: null, new: null },
        createdBy: { old: null, new: null },
        comment: { old: older.comment, new: newer.comment },
        sensingTechnologies: {
          old: older.sensingTechnologies,
          new: newer.sensingTechnologies,
        },
        powerRequirement: { old: null, new: newer.powerRequirement },
      },
    });
    renderRoute(
      <EntityRevisionView
        entity={pickupDefinition}
        entityId={7}
        snapshot={newer}
        older={older}
        newer={newer}
        compared
        changes={diff.changes}
        editable={false}
        ready
      />,
      '/pickups/7/revisions/11/12',
    );

    const technologyCells = within(
      screen.getByRole('row', { name: /Sensing technologies/ }),
    ).getAllByRole('cell');
    expect(technologyCells[0]).toHaveTextContent('Piezo + Microphone');
    expect(technologyCells[1]).toHaveTextContent('Microphone + Piezo');
    const powerCells = within(
      screen.getByRole('row', { name: /Power requirement/ }),
    ).getAllByRole('cell');
    expect(powerCells[1]).toHaveTextContent('Active');
  });
});
