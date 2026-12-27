import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EntityEditor } from '@/components/entities/entity-editor';
import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import { json, requestBody, requestUrl, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { brandDefinition } from './brand-definition';
import { BrandForm } from './brand-form';

const baseBrand = {
  id: 7,
  baseRevisionId: 20,
  name: 'Yamaha',
  description: 'Instrument maker',
  country: { id: 'JP', name: 'Japan' },
  hasGuitars: true,
  websites: ['https://usa.yamaha.com', 'https://twitch.tv/yamaha'],
};

describe('BrandForm', () => {
  it('tracks website reordering and submits flattened websites', async () => {
    const user = userEvent.setup();
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['countries', 'lookup'], [baseBrand.country]);
    const fetchMock = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_url, options) =>
        Promise.resolve(
          json(
            options?.method === 'POST'
              ? {
                  ...baseBrand,
                  id: 21,
                  brandId: 7,
                  status: 'Committed',
                  version: 2,
                  parentRevisionId: 20,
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
              : baseBrand,
          ),
        ),
      );
    renderRoute(
      <EntityEditor entity={brandDefinition} form={BrandForm} mode="edit" />,
      '/brands/7/edit',
      '/brands/:id/edit',
      [{ path: '/brands/7/revisions/21', element: <p>Saved brand</p> }],
    );
    const submit = await screen.findByRole('button', { name: 'Edit brand' });
    expect(submit).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Move website 2 up' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Edit summary' }),
      'Reorder websites',
    );
    expect(submit).toBeEnabled();
    await user.click(submit);
    await screen.findByText('Saved brand');
    const post = fetchMock.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(requestUrl(post?.[0])).toContain('/api/brands/7/revisions');
    expect(requestBody(post?.[1])).toEqual({
      baseRevisionId: 20,
      name: 'Yamaha',
      description: 'Instrument maker',
      countryId: 'JP',
      websites: ['https://twitch.tv/yamaha', 'https://usa.yamaha.com'],
      comment: 'Reorder websites',
    });
  });
});
