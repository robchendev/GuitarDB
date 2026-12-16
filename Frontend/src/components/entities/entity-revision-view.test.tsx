import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import type {
  EntityField,
  EntityFrame,
  EntityRevision,
} from '@/types/entities';

import { EntityRevisionView } from './entity-revision-view';

const entity: EntityFrame & { revisionFields: EntityField<EntityRevision>[] } =
  {
    label: 'Guitar',
    plural: 'Guitars',
    path: '/guitars',
    fieldLabels: {
      name: 'Model',
      description: 'Description',
      comment: 'Edit summary',
    },
    revisionFields: [],
  };

const snapshot: EntityRevision = {
  id: 11,
  name: '114ce',
  description: 'Spruce top',
  comment: 'Initial revision',
  status: 'Committed',
  version: 1,
  parentRevisionId: null,
  createdBy: 'Author',
  createdById: 1,
  createdAt: '2026-11-20T09:00:00Z',
  updatedAt: null,
  rowVersion: 1,
};

describe('EntityRevisionView', () => {
  it('hyperlinks the entity ID when an entity exists', () => {
    render(
      <MemoryRouter>
        <EntityRevisionView
          entity={entity}
          entityId={7}
          snapshot={snapshot}
          older={undefined}
          newer={snapshot}
          compared={false}
          changes={undefined}
          editable={false}
          ready
        />
      </MemoryRouter>,
    );

    const entityLink = screen.getByRole('link', { name: '#7' });
    expect(entityLink).toHaveAttribute('href', '/guitars/7');
    expect(entityLink.closest('p')).toHaveTextContent(
      /^Guitar #7 · Committed$/,
    );
  });

  it('hyperlinks the entity name when IDs are hidden', () => {
    render(
      <MemoryRouter>
        <EntityRevisionView
          entity={{ ...entity, showIds: false }}
          entityId={7}
          snapshot={snapshot}
          older={undefined}
          newer={snapshot}
          compared={false}
          changes={undefined}
          editable={false}
          ready
        />
      </MemoryRouter>,
    );

    const entityLink = screen.getByRole('link', { name: snapshot.name });
    expect(entityLink).toHaveAttribute('href', '/guitars/7');
    expect(entityLink.closest('p')).toHaveTextContent(
      /^Guitar: 114ce · Committed$/,
    );
    expect(screen.queryByRole('link', { name: '#7' })).not.toBeInTheDocument();
  });

  it('renders new entity proposals without an entity ID link', () => {
    const draft: EntityRevision = {
      ...snapshot,
      status: 'Draft',
      version: null,
    };

    render(
      <MemoryRouter>
        <EntityRevisionView
          entity={entity}
          entityId={null}
          snapshot={draft}
          older={undefined}
          newer={draft}
          compared={false}
          changes={undefined}
          editable={false}
          ready
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/New guitar proposal/)).toBeVisible();
    expect(screen.queryByRole('link', { name: /^#/ })).not.toBeInTheDocument();
  });
});
