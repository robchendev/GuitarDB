import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  json,
  requestBody,
  requestUrl,
  sessionUser,
  specificationOptions,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { MaterialCatalogManager } from './material-catalog-manager';
import { MaterialDetails } from './material-details';

it.each([
  ['materialConstructions', 'Material constructions'],
  ['materialGrades', 'Material grades'],
] as const)(
  'adds and renames %s and refreshes the actual shared lookup list',
  async (type, label) => {
    setCurrentUser(sessionUser(['Admin']));
    let lookups = [{ id: 42, name: 'Original' }];
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((input, options) => {
        const path = new URL(requestUrl(input)).pathname;
        if (path === '/api/guitars/specifications')
          return Promise.resolve(
            json({ ...specificationOptions, [type]: lookups }),
          );
        if (
          path === `/api/materialcatalog/${type}` &&
          options?.method === 'POST'
        ) {
          expect(requestBody(options)).toEqual({ name: 'New option' });
          lookups = [...lookups, { id: 43, name: 'New option' }];
          return Promise.resolve(json(lookups[1], 201));
        }
        if (
          path === `/api/materialcatalog/${type}/42` &&
          options?.method === 'PUT'
        ) {
          expect(requestBody(options)).toEqual({ name: 'Correct name' });
          lookups = [{ id: 42, name: 'Correct name' }, lookups[1]!];
          return Promise.resolve(json(lookups[0]));
        }
        throw new Error(
          `Unexpected request ${options?.method ?? 'GET'} ${path}`,
        );
      });
    const user = userEvent.setup();
    renderRoute(<MaterialCatalogManager />);
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Catalog' }),
      type,
    );
    expect(await screen.findByRole('cell', { name: 'Original' })).toBeVisible();
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      '  New option  ',
    );
    await user.click(screen.getByRole('button', { name: 'Add lookup' }));
    expect(
      await screen.findByRole('cell', { name: 'New option' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Rename Original (#42)' }),
    );
    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).toHaveFocus();
    await user.clear(name);
    await user.type(name, ' Correct name ');
    await user.click(screen.getByRole('button', { name: 'Save name' }));
    expect(
      await screen.findByRole('cell', { name: 'Correct name' }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('row', { name: /Correct name/ })).getByText(
        '#42',
      ),
    ).toBeVisible();
    expect(screen.getByRole('region', { name: label })).toBeVisible();
    expect(queryClient.getQueryData(['guitar-specifications'])).toEqual({
      ...specificationOptions,
      [type]: lookups,
    });
    expect(
      fetch.mock.calls.filter(([input]) =>
        requestUrl(input).endsWith('/guitars/specifications'),
      ),
    ).toHaveLength(3);
  },
);

it('validates blank input, blocks duplicate submissions while pending and retains actionable duplicate errors', async () => {
  setCurrentUser(sessionUser(['Admin']));
  queryClient.setQueryData(['guitar-specifications'], specificationOptions);
  const pending = deferred<Response>();
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) =>
      options?.method === 'POST'
        ? pending.promise
        : requestUrl(input).endsWith('/guitars/specifications')
          ? Promise.resolve(json(specificationOptions))
          : Promise.reject(new Error('Unexpected request')),
    );
  const user = userEvent.setup();
  renderRoute(<MaterialCatalogManager />);
  await user.click(screen.getByRole('button', { name: 'Add lookup' }));
  expect(await screen.findByText('Enter a name.')).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
  await user.type(
    screen.getByRole('textbox', { name: 'Name' }),
    'Existing name',
  );
  await user.click(screen.getByRole('button', { name: 'Add lookup' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Add lookup' })).toBeDisabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Add lookup' }));
  expect(fetch).toHaveBeenCalledOnce();
  pending.resolve(
    json('A lookup with this name already exists in this catalog.', 409),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'A lookup with this name already exists',
  );
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
    'Existing name',
  );
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Add lookup' })).toBeEnabled(),
  );
});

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
    <MaterialDetails />,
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
  renderRoute(<MaterialDetails />, '/materials/42', '/materials/:id');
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
