import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { EntityRevision } from '@/components/entities/entity-revision';
import { json, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { brandDefinition } from './brand-definition';

const baseBrand = {
  id: 7,
  baseRevisionId: 20,
  name: 'Yamaha',
  description: 'Instrument maker',
  country: { id: 'JP', name: 'Japan' },
  hasGuitars: true,
  websites: ['https://usa.yamaha.com', 'https://twitch.tv/yamaha'],
};

describe('brandDefinition', () => {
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
