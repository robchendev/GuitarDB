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

it('labels tutorial activity by public version while comparing the actual revision IDs', () => {
  renderRoute(<RevisionLink revision={committed} />);
  expect(screen.getByRole('link', { name: 'v3' })).toHaveAttribute(
    'href',
    '/tutorials/7/revisions/82/64',
  );
});

it('labels an initial private tutorial draft and links to its editor', () => {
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
  expect(screen.getByRole('link', { name: 'Draft' })).toHaveAttribute(
    'href',
    '/tutorials/new/revisions/82/edit',
  );
});
