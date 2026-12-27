import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { json, requestUrl, revision, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import { readableDate } from '@/utils/dates';
import { EntityRevision } from '@/components/entities/entity-revision';

import { guitarDefinition } from './guitar-definition';
import { GuitarType, PickupPosition } from '../types/specifications';

const us = { id: 'US', name: 'United States' };
const ca = { id: 'CA', name: 'Canada' };

describe('revision comparison views', () => {
  it.each([
    ['Made in', null, us],
    ['Made in', us, ca],
    ['Made in', us, null],
    ['Brand', null, { id: 1, name: 'First brand' }],
    ['Brand', { id: 1, name: 'First brand' }, { id: 2, name: 'Second brand' }],
    ['Brand', { id: 1, name: 'First brand' }, null],
  ])(
    'renders %s addition, replacement or removal using actual old/new columns %#',
    async (label, beforeCountry, afterCountry) => {
      const field = label === 'Made in' ? 'country' : label.toLowerCase();
      setCurrentUser(sessionUser());
      const older = {
        ...revision,
        id: 10,
        version: 1,
        status: 'Committed',
        [field]: beforeCountry,
      };
      const newer = {
        ...revision,
        parentRevisionId: 10,
        [field]: afterCountry,
      };
      vi.mocked(fetch).mockImplementation((input) => {
        const url = new URL(requestUrl(input));
        if (url.pathname.endsWith('/diff'))
          return Promise.resolve(
            json({
              entityId: 7,
              rowVersion: 42,
              changes: {
                id: { old: 10, new: 11 },
                version: { old: 1, new: null },
                createdAt: { old: older.createdAt, new: newer.createdAt },
                createdBy: { old: 'Author', new: 'Author' },
                comment: { old: older.comment, new: newer.comment },
                [field]: { old: beforeCountry, new: afterCountry },
              },
            }),
          );
        return Promise.resolve(
          json(url.pathname.endsWith('/10') ? older : newer),
        );
      });
      renderRoute(
        <EntityRevision entity={guitarDefinition} />,
        '/guitars/7/revisions/11',
        '/guitars/:id/revisions/:revisionId1',
      );
      const table = await screen.findByRole('table', {
        name: 'Guitar revision',
      });
      const country = within(table).getByRole('row', {
        name: new RegExp(`^${label} `),
      });
      const cells = within(country).getAllByRole('cell');
      expect(cells.map((cell) => cell.textContent)).toEqual([
        beforeCountry ? `${beforeCountry.name} (#${beforeCountry.id})` : '',
        afterCountry ? `${afterCountry.name} (#${afterCountry.id})` : '',
      ]);
      expect(
        screen.getByRole('link', { name: 'Edit This Revision' }),
      ).toHaveAttribute('href', '/guitars/7/revisions/11/edit');
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(([input]) =>
            requestUrl(input).includes('revisionId1=11&revisionId2=10'),
          ),
      ).toBe(true);
    },
  );

  it('uses the explicit comparison rather than silently replacing it with the parent', async () => {
    const snapshot = { ...revision, parentRevisionId: 8 };
    vi.mocked(fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      if (url.pathname.endsWith('/diff'))
        return Promise.resolve(
          json({
            entityId: 7,
            rowVersion: 42,
            changes: {
              id: { old: 9, new: 11 },
              version: { old: 1, new: null },
              createdAt: { old: revision.createdAt, new: revision.createdAt },
              createdBy: { old: 'Author', new: 'Author' },
              comment: { old: 'Original', new: revision.comment },
              description: {
                old: 'old paragraph\r\nunchanged',
                new: 'new paragraph\ninserted\nunchanged',
              },
            },
          }),
        );
      return Promise.resolve(
        json(
          url.pathname.endsWith('/9')
            ? {
                ...revision,
                id: 9,
                version: 1,
                status: 'Committed',
                description: 'old paragraph\r\nunchanged',
              }
            : {
                ...snapshot,
                description: 'new paragraph\ninserted\nunchanged',
                updatedBy: 'Reviewer',
                updatedAt: '2026-11-20T09:00:00Z',
              },
        ),
      );
    });
    renderRoute(
      <EntityRevision entity={guitarDefinition} />,
      '/guitars/7/revisions/11/9',
      '/guitars/:id/revisions/:revisionId1/:revisionId2',
    );
    const table = await screen.findByRole('table', { name: 'Guitar revision' });
    const action = within(table).getByRole('row', {
      name: /Last recorded action/,
    });
    expect(action).toHaveTextContent(readableDate('2026-11-20T09:00:00Z'));
    expect(
      within(action).getByRole('link', { name: '@Reviewer' }),
    ).toHaveAttribute('href', '/users/Reviewer');
    const description = within(table).getByRole('row', { name: /Description/ });
    const cells = within(description).getAllByRole('cell');
    expect(
      cells.map((cell) =>
        Array.from(
          cell.querySelectorAll('p'),
          (paragraph) => paragraph.textContent,
        ),
      ),
    ).toEqual([
      ['old paragraph', '', 'unchanged'],
      ['new paragraph', 'inserted', 'unchanged'],
    ]);
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some(([input]) => requestUrl(input).endsWith('/8')),
    ).toBe(false);
    expect(
      screen.queryByRole('link', { name: 'Edit This Revision' }),
    ).not.toBeInTheDocument();
  });

  it('renders an owner-only initial draft with working edit links', async () => {
    setCurrentUser(sessionUser());
    vi.mocked(fetch).mockResolvedValue(json({ ...revision, guitarId: null }));
    renderRoute(
      <EntityRevision entity={guitarDefinition} />,
      '/guitars/new/revisions/11',
      '/guitars/:id/revisions/:revisionId1',
    );
    await screen.findByRole('table', { name: 'Guitar revision' });
    expect(
      screen.getByRole('link', { name: 'Edit This Revision' }),
    ).toHaveAttribute('href', '/guitars/new/revisions/11/edit');
    expect(
      screen.queryByRole('link', { name: 'Details' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'History' }),
    ).not.toBeInTheDocument();
  });

  it('rejects a snapshot belonging to another guitar', async () => {
    vi.mocked(fetch).mockResolvedValue(json(revision));
    renderRoute(
      <EntityRevision entity={guitarDefinition} />,
      '/guitars/8/revisions/11',
      '/guitars/:id/revisions/:revisionId1',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'does not belong to this guitar',
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('keeps access failures actionable', async () => {
    vi.mocked(fetch).mockResolvedValue(
      json('Revision not found or user has no access', 404),
    );
    renderRoute(
      <EntityRevision entity={guitarDefinition} />,
      '/guitars/7/revisions/11',
      '/guitars/:id/revisions/:revisionId1',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Revision not found or user has no access',
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows both construction snapshots and complete reordered pickup sequences across a type change', async () => {
    const pickup = {
      id: 8,
      name: 'Shared model',
      brand: null,
      sensingTechnologies: [1],
      magneticCoilConstruction: 2,
      powerRequirement: 1,
    };
    const beforePickups = [
      { ordinal: 0, pickup, pickupText: null, position: PickupPosition.Neck },
      {
        ordinal: 1,
        pickup: null,
        pickupText: 'Custom pickup',
        position: PickupPosition.Contact,
      },
      { ordinal: 2, pickup, pickupText: null, position: PickupPosition.Bridge },
    ];
    const afterPickups = [
      { ...beforePickups[2], ordinal: 0 },
      { ...beforePickups[0], ordinal: 1 },
      { ...beforePickups[1], ordinal: 2 },
    ];
    const older = {
      ...revision,
      id: 10,
      status: 'Committed',
      version: 1,
      topMaterial: { id: 3, name: 'Spruce' },
      pickups: beforePickups,
    };
    const newer = {
      ...revision,
      parentRevisionId: 10,
      guitarType: GuitarType.SolidBodyElectric,
      bodyMaterial: { id: 4, name: 'Mahogany' },
      pickups: afterPickups,
    };
    vi.mocked(fetch).mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes('/diff'))
        return Promise.resolve(
          json({
            entityId: 7,
            rowVersion: 42,
            changes: {
              id: { old: 10, new: 11 },
              version: { old: 1, new: null },
              createdAt: { old: revision.createdAt, new: revision.createdAt },
              createdBy: { old: 'Author', new: 'Author' },
              comment: { old: revision.comment, new: revision.comment },
              guitarType: {
                old: GuitarType.Acoustic,
                new: GuitarType.SolidBodyElectric,
              },
              topMaterial: { old: older.topMaterial, new: null },
              bodyMaterial: { old: null, new: newer.bodyMaterial },
              pickups: { old: beforePickups, new: afterPickups },
            },
          }),
        );
      return Promise.resolve(json(url.endsWith('/10') ? older : newer));
    });
    renderRoute(
      <EntityRevision entity={guitarDefinition} />,
      '/guitars/7/revisions/11',
      '/guitars/:id/revisions/:revisionId1',
    );
    const table = await screen.findByRole('table', { name: 'Guitar revision' });
    expect(
      within(table).getByRole('row', { name: /^Guitar type / }),
    ).toHaveTextContent('AcousticSolid-body electric');
    const [previousTopMaterial, newTopMaterial] = within(
      within(table).getByRole('row', { name: /^Top material / }),
    ).getAllByRole('cell');
    expect(previousTopMaterial).toHaveTextContent('Spruce');
    expect(newTopMaterial).toHaveTextContent(/^$/);
    const [previousBodyMaterial, newBodyMaterial] = within(
      within(table).getByRole('row', { name: /^Body material / }),
    ).getAllByRole('cell');
    expect(previousBodyMaterial).toHaveTextContent(/^$/);
    expect(newBodyMaterial).toHaveTextContent('Mahogany');
    const cells = within(
      within(table).getByRole('row', { name: /^Factory pickups / }),
    ).getAllByRole('cell');
    expect(
      cells.map((cell) =>
        within(cell)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ),
    ).toEqual([
      [
        'Shared model (Magnetic) · Neck',
        'Custom pickup · Contact',
        'Shared model (Magnetic) · Bridge',
      ],
      [
        'Shared model (Magnetic) · Bridge',
        'Shared model (Magnetic) · Neck',
        'Custom pickup · Contact',
      ],
    ]);
  });
});
