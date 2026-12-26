import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  json,
  requestUrl,
  sessionUser,
  specificationOptions,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { MaterialDetails } from './material-details';
import { EntityRevision } from '@/components/entities/entity-revision';
import { revision } from '@/testing/fixtures';
import { revisionSchemaFor } from '../types/material';
import { materialDefinitions } from './material-definition';

it('requires a named confirmation modal and refreshes options after deletion', async () => {
  setCurrentUser(sessionUser(['Admin']));
  const lookup = { id: 42, name: 'Unused material', description: null };
  queryClient.setQueryData(['materials', 'detail', 42], lookup);
  queryClient.setQueryData(['guitar-specifications'], {
    ...specificationOptions,
    materials: [lookup],
  });
  const pending = deferred<Response>();
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) => {
      if (options?.method === 'DELETE') {
        expect(requestUrl(input)).toContain('/api/materials/42');
        return pending.promise;
      }
      if (requestUrl(input).endsWith('/guitars/specifications'))
        return Promise.resolve(
          json({ ...specificationOptions, materials: [] }),
        );
      if (requestUrl(input).includes('/moderation/entities/Material/42'))
        return Promise.resolve(json({ isLocked: false, rowVersion: 1 }));
      return Promise.resolve(json(lookup));
    });
  const user = userEvent.setup();
  const { router } = renderRoute(
    <MaterialDetails resource="materials" />,
    '/materials/42',
    '/materials/:id',
    [{ path: '/materials', element: <h1>Materials</h1> }],
  );
  const opener = await screen.findByRole('button', { name: 'Delete material' });
  await user.click(opener);
  expect(
    screen.getByRole('dialog', {
      name: 'Confirm deletion for "Unused material" (#42)',
    }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  const deletions = () =>
    fetch.mock.calls.filter(([, options]) => options?.method === 'DELETE');
  expect(deletions()).toHaveLength(0);
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(opener).toHaveFocus();
  await user.click(opener);
  const dialog = within(screen.getByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Delete material' }));
  await waitFor(() =>
    expect(
      dialog.getByRole('button', { name: 'Delete material' }),
    ).toBeDisabled(),
  );
  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
  await user.click(dialog.getByRole('button', { name: 'Delete material' }));
  expect(deletions()).toHaveLength(1);
  pending.resolve(new Response(null, { status: 204 }));
  expect(
    await screen.findByRole('heading', { name: 'Materials' }),
  ).toBeVisible();
  expect(router.state.location.pathname).toBe('/materials');
  expect(
    queryClient.getQueryState(['guitar-specifications'])?.isInvalidated,
  ).toBe(true);
});

it('keeps referenced-material failures in the modal without losing the lookup', async () => {
  setCurrentUser(sessionUser(['Admin']));
  const lookup = { id: 42, name: 'Referenced material', description: null };
  queryClient.setQueryData(['materials', 'detail', 42], lookup);
  vi.mocked(fetch).mockImplementation((input, options) =>
    Promise.resolve(
      options?.method === 'DELETE'
        ? json(
            'This material is referenced by a guitar or revision and cannot be deleted.',
            409,
          )
        : requestUrl(input).includes('/moderation/entities/Material/42')
          ? json({ isLocked: false, rowVersion: 1 })
          : json(lookup),
    ),
  );
  const user = userEvent.setup();
  renderRoute(
    <MaterialDetails resource="materials" />,
    '/materials/42',
    '/materials/:id',
  );
  await user.click(
    await screen.findByRole('button', { name: 'Delete material' }),
  );
  const dialog = within(screen.getByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Delete material' }));
  expect(await dialog.findByRole('alert')).toHaveTextContent(
    'referenced by a guitar or revision',
  );
  expect(screen.getByRole('dialog')).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Referenced material' }),
  ).toBeVisible();
  expect(dialog.getByRole('button', { name: 'Delete material' })).toBeEnabled();
});

it.each(['materials', 'material-construction-grades'] as const)(
  'reads historical %s content without revision editing or reversion actions',
  async (resource) => {
    setCurrentUser(sessionUser(['Admin']));
    const key =
      resource === 'materials' ? 'materialId' : 'materialConstructionGradeId';
    const snapshot = revisionSchemaFor(resource).parse({
      ...revision,
      [key]: 42,
      name: 'Historical definition',
      description: 'Historical content',
      status: 'Committed',
      version: 1,
      parentRevisionId: null,
    });
    queryClient.setQueryData([resource, 'revision', snapshot.id], snapshot);
    queryClient.setQueryData([resource, 'detail', 42], {
      id: 42,
      name: 'Current definition',
      description: 'Current content',
      baseRevisionId: snapshot.id,
    });
    renderRoute(
      <EntityRevision entity={materialDefinitions[resource]} />,
      `/${resource}/42/revisions/${snapshot.id}`,
      `/${resource}/:id/revisions/:revisionId1`,
    );
    expect(await screen.findByText('Historical content')).toBeVisible();
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
      'href',
      `/${resource}/42/revisions`,
    );
    expect(
      screen.queryByRole('link', { name: 'Edit' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Edit This Revision' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Revert' }),
    ).not.toBeInTheDocument();
  },
);
