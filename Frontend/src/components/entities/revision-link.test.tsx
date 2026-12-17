import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { renderRoute } from '@/testing/render';
import type { RevisionMetadataWithEntityIdentifier } from '@/types/revisions';

import { RevisionLink } from './revision-link';

const committed: RevisionMetadataWithEntityIdentifier = {
  id: 82,
  entityId: 7,
  entityType: 'Tutorial',
  entityName: 'Practice',
  status: 'Committed',
  version: 3,
  parentRevisionId: 64,
  rowVersion: 1,
  comment: 'Add a variation',
  createdBy: 'Author',
  createdAt: null,
  updatedAt: null,
  updatedBy: null,
};

it('links tutorial activity using the global revision ID', () => {
  renderRoute(<RevisionLink revision={committed} />);
  expect(screen.getByRole('link', { name: 'r82' })).toHaveAttribute(
    'href',
    '/tutorials/7/revisions/82/64',
  );
});

it('links initial tutorial drafts by global revision ID to their editor', () => {
  renderRoute(
    <RevisionLink
      revision={{
        ...committed,
        status: 'Draft',
        version: null,
        entityId: null,
        parentRevisionId: null,
      }}
      edit
    />,
  );
  expect(screen.getByRole('link', { name: 'r82' })).toHaveAttribute(
    'href',
    '/tutorials/new/revisions/82/edit',
  );
});
