import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { EntityRevision } from '@/components/entities/entity-revision';
import { json, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { luthierDefinition } from './luthier-definition';

const baseLuthier = {
  id: 3,
  baseRevisionId: 10,
  name: 'River Workshop',
  description: 'Acoustic builder',
  country: { id: 'CA', name: 'Canada' },
  websites: ['https://river.example.test', 'https://twitch.tv/river'],
};

describe('luthierDefinition', () => {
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
