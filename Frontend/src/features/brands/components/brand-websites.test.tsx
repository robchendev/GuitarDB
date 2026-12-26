import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EntityDetails } from '@/components/entities/entity-details';
import { EntityEditor } from '@/components/entities/entity-editor';
import { EntityRevision } from '@/components/entities/entity-revision';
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

describe('brand website links wiring', () => {
  it('renders Websites directly below Guitars and above Description without a Links section', async () => {
    vi.mocked(fetch).mockResolvedValue(json(baseBrand));
    renderRoute(
      <EntityDetails entity={brandDefinition} />,
      '/brands/7',
      '/brands/:id',
    );
    await screen.findByRole('heading', { level: 1, name: 'Yamaha' });
    const guitarsTerm = screen.getByText('Guitars', { selector: 'dt' });
    const websitesTerm = screen.getByText('Websites', { selector: 'dt' });
    const descriptionHeading = screen.getByRole('heading', {
      level: 2,
      name: 'Description',
    });
    expect(guitarsTerm.nextElementSibling?.nextElementSibling).toBe(
      websitesTerm,
    );
    expect(
      websitesTerm.compareDocumentPosition(descriptionHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.queryByRole('heading', { name: 'Links' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'https://usa.yamaha.com' }),
    ).toBeVisible();
  });

  it('shows an em dash when a brand has no websites', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ ...baseBrand, websites: [] }));
    renderRoute(
      <EntityDetails entity={brandDefinition} />,
      '/brands/7',
      '/brands/:id',
    );
    await screen.findByRole('heading', { level: 1, name: 'Yamaha' });
    expect(
      screen.getByText('Websites', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('\u2014');
  });

  it('tracks reordering in the editor and submits flattened websites', async () => {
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

  it('renders added and removed websites in brand revision diffs', async () => {
    const older = {
      ...baseBrand,
      id: 20,
      brandId: 7,
      status: 'Committed',
      version: 1,
      parentRevisionId: null,
      rowVersion: 1,
      comment: 'Initial',
      createdBy: 'Author',
      createdById: 1,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: null,
      updatedBy: null,
      updatedById: null,
      isModerated: false,
      websites: ['https://old.example.test'],
    };
    const newer = {
      ...older,
      id: 21,
      version: 2,
      parentRevisionId: 20,
      comment: 'Replace website',
      websites: ['https://new.example.test'],
    };
    vi.mocked(fetch).mockImplementation((url) => {
      const path = requestUrl(url);
      if (path.includes('/revisions/diff')) {
        return Promise.resolve(
          json({
            entityId: 7,
            rowVersion: 1,
            changes: {
              id: { old: 20, new: 21 },
              version: { old: 1, new: 2 },
              createdAt: { old: older.createdAt, new: newer.createdAt },
              createdBy: { old: 'Author', new: 'Author' },
              comment: { old: 'Initial', new: 'Replace website' },
              websites: { old: older.websites, new: newer.websites },
            },
          }),
        );
      }
      if (path.endsWith('/revisions/20')) return Promise.resolve(json(older));
      return Promise.resolve(json(newer));
    });
    renderRoute(
      <EntityRevision entity={brandDefinition} />,
      '/brands/7/revisions/20/21',
      '/brands/:id/revisions/:revisionId1/:revisionId2',
    );
    expect(
      (await screen.findByRole('link', { name: 'https://old.example.test' }))
        .parentElement,
    ).toHaveAttribute('data-change', 'removed');
    expect(
      screen.getByRole('link', { name: 'https://new.example.test' })
        .parentElement,
    ).toHaveAttribute('data-change', 'added');
  });
});
