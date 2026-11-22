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

it.each([
  ['materials', 'Materials'],
  ['materialConstructions', 'Material constructions'],
  ['materialGrades', 'Material grades'],
] as const)(
  'adds and renames %s and refreshes the actual shared lookup list',
  async (type, label) => {
    setCurrentUser(sessionUser(['Moderator']));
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
  setCurrentUser(sessionUser(['Moderator']));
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

it('requires the admin Danger Zone toggle and a named modal, then refreshes options after deletion', async () => {
  setCurrentUser(sessionUser(['Admin']));
  const lookup = { id: 42, name: 'Unused material' };
  queryClient.setQueryData(['guitar-specifications'], {
    ...specificationOptions,
    materials: [lookup],
  });
  const pending = deferred<Response>();
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) => {
      if (options?.method === 'DELETE') {
        expect(requestUrl(input)).toContain(
          '/api/materialcatalog/materials/42',
        );
        return pending.promise;
      }
      return Promise.resolve(json({ ...specificationOptions, materials: [] }));
    });
  const user = userEvent.setup();
  renderRoute(<MaterialCatalogManager />);
  const toggle = screen.getByRole('checkbox', {
    name: 'Danger Zone: enable material deletion',
  });
  expect(
    screen.queryByRole('button', { name: 'Delete Unused material (#42)' }),
  ).not.toBeInTheDocument();
  await user.click(toggle);
  const opener = screen.getByRole('button', {
    name: 'Delete Unused material (#42)',
  });
  await user.click(opener);
  expect(
    screen.getByRole('dialog', {
      name: 'Confirm deletion for "Unused material" (#42)',
    }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  expect(fetch).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(opener).toHaveFocus();
  await user.click(opener);
  await user.click(screen.getByRole('button', { name: 'Delete material' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Delete material' }),
    ).toBeDisabled(),
  );
  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Delete material' }));
  expect(fetch).toHaveBeenCalledOnce();
  pending.resolve(new Response(null, { status: 204 }));
  expect(await screen.findByText('No lookup options yet.')).toBeVisible();
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(toggle).not.toBeChecked();
});

it('keeps referenced-material failures in the modal without losing the lookup', async () => {
  setCurrentUser(sessionUser(['Admin']));
  queryClient.setQueryData(['guitar-specifications'], {
    ...specificationOptions,
    materials: [{ id: 42, name: 'Referenced material' }],
  });
  vi.mocked(fetch).mockResolvedValue(
    json(
      'This material is referenced by a guitar or revision and cannot be deleted.',
      409,
    ),
  );
  const user = userEvent.setup();
  renderRoute(<MaterialCatalogManager />);
  await user.click(
    screen.getByRole('checkbox', {
      name: 'Danger Zone: enable material deletion',
    }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Delete Referenced material (#42)' }),
  );
  await user.click(screen.getByRole('button', { name: 'Delete material' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'referenced by a guitar or revision',
  );
  expect(screen.getByRole('dialog')).toBeVisible();
  expect(
    screen.getByRole('cell', { name: 'Referenced material' }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Delete material' })).toBeEnabled();
});

it('does not expose deletion for moderators or for constructions and grades', async () => {
  setCurrentUser(sessionUser(['Moderator']));
  queryClient.setQueryData(['guitar-specifications'], specificationOptions);
  const user = userEvent.setup();
  renderRoute(<MaterialCatalogManager />);
  expect(
    screen.queryByRole('checkbox', { name: /Danger Zone/ }),
  ).not.toBeInTheDocument();
  setCurrentUser(sessionUser(['Admin']));
  expect(
    await screen.findByRole('checkbox', { name: /Danger Zone/ }),
  ).toBeVisible();
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Catalog' }),
    'materialGrades',
  );
  expect(
    screen.queryByRole('checkbox', { name: /Danger Zone/ }),
  ).not.toBeInTheDocument();
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Catalog' }),
    'materialConstructions',
  );
  expect(
    screen.queryByRole('checkbox', { name: /Danger Zone/ }),
  ).not.toBeInTheDocument();
});
