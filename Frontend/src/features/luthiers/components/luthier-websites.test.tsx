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

describe('luthier website links wiring', () => {
  it('renders Websites directly below Guitars and above Description without a Links section', async () => {
    vi.mocked(fetch).mockResolvedValue(json(baseLuthier));
    renderRoute(
      <EntityDetails entity={luthierDefinition} />,
      '/luthiers/3',
      '/luthiers/:id',
    );
    await screen.findByRole('heading', { level: 1, name: 'River Workshop' });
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
      screen.getByRole('link', { name: 'https://river.example.test' }),
    ).toBeVisible();
  });

  it('shows an em dash when a luthier has no websites', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ ...baseLuthier, websites: [] }));
    renderRoute(
      <EntityDetails entity={luthierDefinition} />,
      '/luthiers/3',
      '/luthiers/:id',
    );
    await screen.findByRole('heading', { level: 1, name: 'River Workshop' });
    expect(
      screen.getByText('Websites', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('\u2014');
  });

  it('tracks reordering in the editor and submits flattened websites', async () => {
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

  it('renders added and removed websites in luthier revision diffs', async () => {
    const older = {
      ...baseLuthier,
      id: 10,
      luthierId: 3,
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
      id: 11,
      version: 2,
      parentRevisionId: 10,
      comment: 'Replace website',
      websites: ['https://new.example.test'],
    };
    vi.mocked(fetch).mockImplementation((url) => {
      const path = requestUrl(url);
      if (path.includes('/revisions/diff')) {
        return Promise.resolve(
          json({
            entityId: 3,
            rowVersion: 1,
            changes: {
              id: { old: 10, new: 11 },
              version: { old: 1, new: 2 },
              createdAt: { old: older.createdAt, new: newer.createdAt },
              createdBy: { old: 'Author', new: 'Author' },
              comment: { old: 'Initial', new: 'Replace website' },
              websites: { old: older.websites, new: newer.websites },
            },
          }),
        );
      }
      if (path.endsWith('/revisions/10')) return Promise.resolve(json(older));
      return Promise.resolve(json(newer));
    });
    renderRoute(
      <EntityRevision entity={luthierDefinition} />,
      '/luthiers/3/revisions/10/11',
      '/luthiers/:id/revisions/:revisionId1/:revisionId2',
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
