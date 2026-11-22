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
