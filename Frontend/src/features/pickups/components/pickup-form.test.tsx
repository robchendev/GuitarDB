import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import { json, requestBody, requestUrl, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import {
  MagneticCoilConstruction,
  PickupPowerRequirement,
  PickupSensingTechnology,
} from '@/types/pickup';

import type { Pickup, PickupRevision } from '../types/pickup';

import { PickupForm } from './pickup-form';

const pickup: Pickup = {
  id: 7,
  name: 'Combined pickup',
  brand: null,
  description: 'Original description',
  sensingTechnologies: [
    PickupSensingTechnology.Piezo,
    PickupSensingTechnology.Magnetic,
  ],
  magneticCoilConstruction: MagneticCoilConstruction.Humbucker,
  powerRequirement: PickupPowerRequirement.Active,
  baseRevisionId: 11,
};
const snapshot: PickupRevision = {
  ...pickup,
  id: 12,
  pickupId: 7,
  status: 'Committed',
  version: 2,
  parentRevisionId: 11,
  rowVersion: 42,
  comment: 'Specify the pickup',
  createdBy: 'Author',
  createdById: 1,
  createdAt: '2026-12-01T00:00:00Z',
  updatedBy: null,
  updatedById: null,
  updatedAt: null,
  isModerated: false,
};

function renderForm(initial: Pickup | null = pickup) {
  return renderRoute(
    <PickupForm
      mode={initial === null ? 'create' : 'edit'}
      id={initial?.id ?? null}
      initial={initial}
      reload={vi.fn()}
      reloading={false}
    />,
    initial === null ? '/pickups/create' : '/pickups/7/edit',
    '*',
  );
}

describe('pickup product editing', () => {
  beforeEach(() => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['entity-lock', 'Pickup', pickup.id], {
      isLocked: false,
      rowVersion: 1,
    });
  });

  it('validates the model and submits combined nonmagnetic sensing with an independent active power requirement', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderForm(null);
    await user.click(screen.getByRole('button', { name: 'Create pickup' }));
    const model = screen.getByRole('textbox', { name: 'Model' });
    expect(await screen.findByText('Please enter a model')).toBeVisible();
    expect(model).toHaveAccessibleDescription('Please enter a model');
    expect(fetch).not.toHaveBeenCalled();

    await user.type(model, 'Combined pickup');
    await user.click(screen.getByRole('checkbox', { name: 'Microphone' }));
    await user.click(screen.getByRole('checkbox', { name: 'Piezo' }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Power requirement' }),
      String(PickupPowerRequirement.Active),
    );
    await user.click(screen.getByRole('button', { name: 'Create pickup' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain('/api/pickups');
    expect(requestBody(fetch.mock.calls[0]?.[1])).toEqual({
      name: 'Combined pickup',
      comment: 'Initial revision',
      description: '',
      brandId: null,
      sensingTechnologies: [
        PickupSensingTechnology.Microphone,
        PickupSensingTechnology.Piezo,
      ],
      magneticCoilConstruction: null,
      powerRequirement: PickupPowerRequirement.Active,
    });
  });

  it('preserves the stored technology order when another field is edited', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderForm();
    expect(
      screen.getByRole('combobox', { name: 'Magnetic coil construction' }),
    ).toHaveValue(String(MagneticCoilConstruction.Humbucker));
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' updated',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Update description',
    );
    await user.click(screen.getByRole('button', { name: 'Edit pickup' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      description: 'Original description updated',
      sensingTechnologies: pickup.sensingTechnologies,
      magneticCoilConstruction: MagneticCoilConstruction.Humbucker,
      powerRequirement: PickupPowerRequirement.Active,
      baseRevisionId: pickup.baseRevisionId,
    });
  });

  it('submits unknown classifications as null when no selection is made', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderForm(null);
    await user.type(
      screen.getByRole('textbox', { name: 'Model' }),
      'Unclassified pickup',
    );
    await user.click(screen.getByRole('button', { name: 'Create pickup' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      sensingTechnologies: null,
      magneticCoilConstruction: null,
      powerRequirement: null,
    });
  });

  it('treats a technology-order-only edit as a publishable revision', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderForm({
      ...pickup,
      sensingTechnologies: [
        PickupSensingTechnology.Microphone,
        PickupSensingTechnology.Piezo,
      ],
      magneticCoilConstruction: null,
    });
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Reorder sensing technologies',
    );
    expect(screen.getByRole('button', { name: 'Edit pickup' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Microphone' }));
    await user.click(screen.getByRole('checkbox', { name: 'Microphone' }));
    expect(screen.getByRole('button', { name: 'Edit pickup' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Edit pickup' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      sensingTechnologies: [
        PickupSensingTechnology.Piezo,
        PickupSensingTechnology.Microphone,
      ],
      description: pickup.description,
    });
  });

  it('clears magnetic construction when magnetic sensing is removed without changing power requirement', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole('checkbox', { name: 'Magnetic' }));
    expect(
      screen.getByRole('combobox', { name: 'Power requirement' }),
    ).toHaveValue(String(PickupPowerRequirement.Active));
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Correct sensing technology',
    );
    await user.click(screen.getByRole('button', { name: 'Edit pickup' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      sensingTechnologies: [PickupSensingTechnology.Piezo],
      magneticCoilConstruction: null,
      powerRequirement: PickupPowerRequirement.Active,
    });
  });

  it('disables committed correction classifications and submits their loaded values with a description correction', async () => {
    setCurrentUser(sessionUser(['Moderator']));
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderRoute(
      <PickupForm
        mode="revision"
        id={snapshot.id}
        initial={snapshot}
        reload={vi.fn()}
        reloading={false}
      />,
      `/pickups/${snapshot.pickupId}/revisions/${snapshot.id}/edit`,
      '*',
    );
    for (const checkbox of screen.getAllByRole('checkbox'))
      expect(checkbox).toBeDisabled();
    expect(
      screen.getByRole('combobox', { name: 'Magnetic coil construction' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('combobox', { name: 'Power requirement' }),
    ).toBeDisabled();

    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' corrected',
    );
    await user.click(
      screen.getByRole('button', { name: 'Edit pickup revision' }),
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain(
      `/api/pickups/revisions/${snapshot.id}`,
    );
    expect(fetch.mock.calls[0]?.[1]?.method).toBe('PATCH');
    expect(requestBody(fetch.mock.calls[0]?.[1])).toMatchObject({
      description: 'Original description corrected',
      sensingTechnologies: snapshot.sensingTechnologies,
      magneticCoilConstruction: snapshot.magneticCoilConstruction,
      powerRequirement: snapshot.powerRequirement,
      rowVersion: snapshot.rowVersion,
    });
  });
});
