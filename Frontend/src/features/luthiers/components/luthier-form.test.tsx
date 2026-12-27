import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EntityEditor } from '@/components/entities/entity-editor';
import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import { json, requestBody, requestUrl, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { luthierDefinition } from './luthier-definition';
import { LuthierForm } from './luthier-form';

const baseLuthier = {
  id: 3,
  baseRevisionId: 10,
  name: 'River Workshop',
  description: 'Acoustic builder',
  country: { id: 'CA', name: 'Canada' },
  websites: ['https://river.example.test', 'https://twitch.tv/river'],
};

describe('LuthierForm', () => {
  it('tracks website reordering and submits flattened websites', async () => {
    const user = userEvent.setup();
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['countries', 'lookup'], [baseLuthier.country]);
    const fetchMock = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_url, options) =>
        Promise.resolve(
          json(
            options?.method === 'POST'
              ? {
                  ...baseLuthier,
                  id: 11,
                  luthierId: 3,
                  status: 'Committed',
                  version: 2,
                  parentRevisionId: 10,
                  rowVersion: 2,
                  comment: 'Reorder websites',
                  createdBy: 'Author',
                  createdById: 1,
                  createdAt: '2026-12-01T10:00:00Z',
                  updatedAt: null,
                  updatedBy: null,
                  updatedById: null,
                  isModerated: false,
                }
              : baseLuthier,
          ),
        ),
      );
    renderRoute(
      <EntityEditor
        entity={luthierDefinition}
        form={LuthierForm}
        mode="edit"
      />,
      '/luthiers/3/edit',
      '/luthiers/:id/edit',
      [{ path: '/luthiers/3/revisions/11', element: <p>Saved luthier</p> }],
    );
    const submit = await screen.findByRole('button', { name: 'Edit luthier' });
    expect(submit).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Move website 2 up' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Reorder websites',
    );
    expect(submit).toBeEnabled();
    await user.click(submit);
    await screen.findByText('Saved luthier');
    const post = fetchMock.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestUrl(post?.[0])).toContain('/api/luthiers/3/revisions');
    expect(requestBody(post?.[1])).toEqual({
      baseRevisionId: 10,
      name: 'River Workshop',
      description: 'Acoustic builder',
      countryId: 'CA',
      websites: ['https://twitch.tv/river', 'https://river.example.test'],
      comment: 'Reorder websites',
    });
  });
});
