import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  json,
  page,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import type {
  TunerMachineHead,
  TunerMachineHeadRevision,
} from '../types/tuner-machine-head';

import { TunerMachineHeadForm } from './tuner-machine-head-form';

const tuner: TunerMachineHead = {
  id: 7,
  name: '510',
  brand: { id: 3, name: 'Gotoh' },
  description: 'Original description',
  baseRevisionId: 11,
};
const snapshot: TunerMachineHeadRevision = {
  ...tuner,
  id: 12,
  tunerMachineHeadId: 7,
  status: 'Committed',
  version: 2,
  parentRevisionId: 11,
  rowVersion: 42,
  comment: 'Document tuner',
  createdBy: 'Author',
  createdById: 1,
  createdAt: '2026-12-01T00:00:00Z',
  updatedBy: null,
  updatedById: null,
  updatedAt: null,
  isModerated: false,
};

describe('tuner machine head editing', () => {
  beforeEach(() => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['entity-lock', 'Tuner machine head', 7], {
      isLocked: false,
      rowVersion: 1,
    });
  });

  it('validates the model beside its control and submits the selected brand', async () => {
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_input, options) =>
        Promise.resolve(
          options?.method === 'POST' ? json(snapshot) : page([tuner.brand]),
        ),
      );
    const user = userEvent.setup();
    renderRoute(
      <TunerMachineHeadForm
        mode="create"
        id={null}
        initial={null}
        reload={vi.fn()}
        reloading={false}
      />,
      '/tuner-machine-heads/create',
      '*',
    );
    await user.click(
      screen.getByRole('button', { name: 'Create tuner machine head' }),
    );
    const model = screen.getByRole('textbox', { name: 'Model' });
    expect(await screen.findByText('Please enter a model')).toBeVisible();
    expect(model).toHaveAccessibleDescription('Please enter a model');
    expect(fetch).not.toHaveBeenCalled();
    await user.type(model, '510');
    await user.type(screen.getByRole('combobox', { name: 'Brand' }), 'Gotoh');
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('option', { name: /Gotoh/ }));
    await user.click(
      screen.getByRole('button', { name: 'Create tuner machine head' }),
    );
    await waitFor(() =>
      expect(
        fetch.mock.calls.some(([, options]) => options?.method === 'POST'),
      ).toBe(true),
    );
    const submission = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestUrl(submission?.[0])).toContain('/api/tuner-machine-heads');
    expect(requestBody(submission?.[1])).toEqual({
      name: '510',
      comment: 'Initial revision',
      description: '',
      brandId: 3,
    });
  });

  it('preserves the installed brand and loaded base when submitting a description revision', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(json(snapshot));
    const user = userEvent.setup();
    renderRoute(
      <TunerMachineHeadForm
        mode="edit"
        id={7}
        initial={tuner}
        reload={vi.fn()}
        reloading={false}
      />,
      '/tuner-machine-heads/7/edit',
      '*',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      ' updated',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Clarify description',
    );
    await user.click(
      screen.getByRole('button', { name: 'Edit tuner machine head' }),
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain(
      '/api/tuner-machine-heads/7/revisions',
    );
    expect(requestBody(fetch.mock.calls[0]?.[1])).toEqual({
      name: '510',
      comment: 'Clarify description',
      description: 'Original description updated',
      brandId: 3,
      baseRevisionId: 11,
    });
  });
});
