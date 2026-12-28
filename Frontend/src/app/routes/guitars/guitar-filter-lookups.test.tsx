import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import {
  maxFilterItems,
  serializeFilterTree,
} from '@/lib/entities/filter-tree';
import { json, page, requestFilters, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import { rateLimitMessage } from '@/lib/rate-limit';
import type { FilterGroup } from '@/types/entity-filters';

import GuitarDirectoryRoute from './guitars';
import GuitaristDirectoryRoute from '../guitarists/guitarists';

const alpha = { id: 7, name: 'Alpha' };
const beta = { id: 9, name: 'Beta' };

function lookupResponses() {
  vi.mocked(globalThis.fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    const records = [alpha, beta].filter((record) =>
      url.searchParams.has('id')
        ? record.id === Number(url.searchParams.get('id'))
        : record.name === url.searchParams.get('name'),
    );
    if (url.pathname.endsWith('/lookup')) return Promise.resolve(json(records));
    if (url.pathname === '/api/string-sets')
      return Promise.resolve(
        page(
          records.map((record) => ({
            ...record,
            brand: null,
            gauge: '',
            wrapMaterial: '',
          })),
        ),
      );
    return Promise.resolve(page([]));
  });
}

function addIn(name: string) {
  const root = screen.getByRole('group', { name });
  return within(root)
    .getAllByRole('button', { name: 'Add field' })
    .find((button) => button.closest('[role=group]') === root)!;
}

async function choose(user: ReturnType<typeof userEvent.setup>, name: string) {
  const input = screen.getByRole('combobox', { name: 'Name' });
  await user.clear(input);
  await user.type(input, `${name}{Enter}`);
  await user.click(
    await screen.findByRole('option', {
      name: `${name} (#${name === 'Alpha' ? alpha.id : beta.id})`,
    }),
  );
  return input;
}

const cases = [
  { scope: 'Brand', field: 'brandId', path: '/guitars', navigation: [] },
  { scope: 'Luthier', field: 'luthierId', path: '/guitars', navigation: [] },
  {
    scope: 'Linked guitar',
    field: 'guitarId',
    path: '/guitarists',
    navigation: ['Linked guitar', 'Name'],
  },
  {
    scope: 'Installed string set',
    field: 'stringSetId',
    path: '/guitars',
    navigation: ['Hardware', 'Installed string set', 'Name'],
  },
];

it.each(cases)(
  'keeps independent $scope selections across server searches, mode changes, removal and reload',
  async ({ scope, field, path, navigation }) => {
    lookupResponses();
    const element =
      path === '/guitarists' ? (
        <GuitaristDirectoryRoute />
      ) : (
        <GuitarDirectoryRoute />
      );
    const { router, unmount } = renderRoute(element, path, path);
    const user = userEvent.setup();
    if (navigation.length) {
      await user.click(
        addIn(path === '/guitarists' ? 'Guitarist filters' : 'Guitar filters'),
      );
      for (const name of navigation)
        await user.click(screen.getByRole('button', { name }));
    } else {
      await user.click(
        within(screen.getByRole('group', { name: scope })).getByRole('button', {
          name: 'Name: Name',
        }),
      );
    }
    const popup = screen.getByRole('dialog');
    const input = await choose(user, 'Alpha');
    expect(screen.getByRole('dialog')).toBe(popup);
    expect(input).toHaveFocus();
    expect(await within(popup).findByText('Alpha (#7)')).toBeVisible();
    await user.type(input, 'Beta{Enter}');
    const option = await screen.findByRole('option', { name: 'Beta (#9)' });
    expect(within(popup).getByText('Alpha (#7)')).toBeVisible();
    await user.click(option);
    expect(screen.getByRole('dialog')).toBe(popup);
    expect(await within(popup).findByText('Beta (#9)')).toBeVisible();
    expect(within(popup).queryByText(/was not found/)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Name: Name (2)' }),
    ).toBeVisible();
    await user.type(input, 'Unsubmitted');
    await user.click(within(popup).getByRole('button', { name: 'Name mode' }));
    expect(
      within(popup)
        .getAllByRole('radio')
        .map((choice) => choice.getAttribute('aria-label')),
    ).toEqual([
      'OR (Matches any selected value)',
      'OR (Does not match any selected value)',
    ]);
    await user.click(
      within(popup).getByRole('radio', {
        name: 'OR (Does not match any selected value)',
      }),
    );
    expect(screen.getByRole('combobox', { name: 'Name' })).toBe(input);
    expect(input).toHaveValue('Unsubmitted');
    await user.click(
      within(popup).getByRole('button', { name: 'Clear name #7 filter' }),
    );
    expect(input).toHaveFocus();
    expect(within(popup).getByText('Beta (#9)')).toBeVisible();
    expect(router.state.location.search).toBe('');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const selection: FilterGroup['items'][number] = {
      field,
      value: {
        operator: 'and',
        items: [{ field, value: beta.id, comparison: 'ne' }],
      },
    };
    const expected: FilterGroup = {
      operator: 'and',
      items:
        navigation[0] === 'Hardware'
          ? [{ operator: 'and', fieldset: 'hardware', items: [selection] }]
          : [selection],
    };
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual(expected);
    const saved = `${path}${router.state.location.search}`;
    unmount();
    renderRoute(element, saved, path);
    await user.click(
      await screen.findByRole('button', { name: 'Name: ≠ Beta' }),
    );
    expect(await screen.findByText('Beta (#9)')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Name mode' }));
    expect(
      screen.getByRole('radio', {
        name: 'OR (Does not match any selected value)',
      }),
    ).toBeChecked();
  },
);

it('keeps an unresolved selected ID removable without treating a partial search page as the selected set', async () => {
  lookupResponses();
  const initial: FilterGroup = {
    operator: 'and',
    items: [
      {
        field: 'brandId',
        value: {
          operator: 'and',
          items: [
            {
              operator: 'or',
              items: [
                { field: 'brandId', value: alpha.id },
                { field: 'brandId', value: 999 },
              ],
            },
          ],
        },
      },
    ],
  };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree(initial)}`,
    '/guitars',
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Name: Name (2)' }));
  expect(await screen.findByText('Name #999 was not found.')).toBeVisible();
  expect(await screen.findByText('Alpha (#7)')).toBeVisible();
  const search = screen.getByRole('combobox', { name: 'Name' });
  await user.type(search, '#0{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Use # followed by a positive whole-number ID.',
  );
  expect(screen.getByText('Alpha (#7)')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Clear name #999 filter' }),
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        field: 'brandId',
        value: {
          operator: 'and',
          items: [{ field: 'brandId', value: alpha.id }],
        },
      },
    ],
  });
});

it('rejects a complete expanded selection without dismissing the popup or clearing its search draft', async () => {
  lookupResponses();
  const initial: FilterGroup = {
    operator: 'and',
    items: [
      ...Array.from({ length: maxFilterItems - 2 }, () => ({
        field: 'scaleLength',
        value: 648,
      })),
      {
        field: 'brandId',
        value: {
          operator: 'and',
          items: [{ field: 'brandId', value: alpha.id }],
        },
      },
    ],
  };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree(initial)}`,
    '/guitars',
  );
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Name: Alpha' }));
  const popup = screen.getByRole('dialog');
  const before = router.state.location.search;
  const input = await choose(user, 'Beta');
  expect(screen.getByRole('dialog')).toBe(popup);
  expect(input).toHaveValue('Beta');
  expect(input).toHaveFocus();
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.getByRole('alert')).toHaveTextContent('Filter limit reached');
  expect(within(popup).getByText('Alpha (#7)')).toBeVisible();
  expect(router.state.location.search).toBe(before);
  await user.click(
    within(popup).getByRole('button', { name: 'Clear name #7 filter' }),
  );
  await user.click(await screen.findByRole('option', { name: 'Beta (#9)' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(await within(popup).findByText('Beta (#9)')).toBeVisible();
  expect(screen.getByRole('dialog')).toBe(popup);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    ...initial,
    items: [
      ...initial.items.slice(0, -1),
      {
        field: 'brandId',
        value: {
          operator: 'and',
          items: [{ field: 'brandId', value: beta.id }],
        },
      },
    ],
  });
});

it('keeps repeated lookup instances independent inside an explicitly combined related scope', async () => {
  lookupResponses();
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars',
    '/guitars',
  );
  const user = userEvent.setup();
  const brand = screen.getByRole('group', { name: 'Brand' });
  await user.click(within(brand).getByRole('button', { name: 'Name: Name' }));
  await choose(user, 'Alpha');
  await user.click(screen.getByRole('button', { name: 'Close name filter' }));
  await user.click(addIn('Brand'));
  await user.click(screen.getByRole('button', { name: 'Name' }));
  await choose(user, 'Beta');
  await user.click(screen.getByRole('button', { name: 'Close Add field' }));
  await user.selectOptions(
    within(brand).getByRole('combobox', { name: 'Group operator' }),
    'or',
  );
  await user.click(screen.getByRole('button', { name: 'Name: Alpha' }));
  const popup = within(screen.getByRole('dialog'));
  expect(await popup.findByText('Alpha (#7)')).toBeVisible();
  expect(popup.queryByText('Beta (#9)')).not.toBeInTheDocument();
  await user.click(popup.getByRole('button', { name: 'Clear name #7 filter' }));
  expect(screen.getByRole('button', { name: 'Name: Beta' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        field: 'brandId',
        value: {
          operator: 'or',
          items: [{ field: 'brandId', value: beta.id }],
        },
      },
    ],
  });
});

it('distinguishes closing the popup from deleting its field and preserves the surviving parent scope', async () => {
  lookupResponses();
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars',
    '/guitars',
  );
  const user = userEvent.setup();
  await user.click(
    within(screen.getByRole('group', { name: 'Brand' })).getByRole('button', {
      name: 'Name: Name',
    }),
  );
  await choose(user, 'Alpha');
  await user.click(screen.getByRole('button', { name: 'Close name filter' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const trigger = await screen.findByRole('button', { name: 'Name: Alpha' });
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  await user.click(screen.getByRole('button', { name: 'Remove Name filter' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(addIn('Brand')).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await waitFor(() =>
    expect(
      new URLSearchParams(router.state.location.search).has('filters'),
    ).toBe(false),
  );
});

it('keeps selected values when a server search is rate limited and retries without replacing them', async () => {
  let blocked = true;
  vi.mocked(globalThis.fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (!url.pathname.endsWith('/lookup')) return Promise.resolve(page([]));
    if (url.searchParams.get('name') === 'Beta' && blocked) {
      blocked = false;
      return Promise.resolve(json({ title: 'Options unavailable' }, 429));
    }
    return Promise.resolve(
      json(
        [alpha, beta].filter((record) =>
          url.searchParams.has('id')
            ? record.id === Number(url.searchParams.get('id'))
            : record.name === url.searchParams.get('name'),
        ),
      ),
    );
  });
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars',
    '/guitars',
  );
  const user = userEvent.setup();
  await user.click(
    within(screen.getByRole('group', { name: 'Brand' })).getByRole('button', {
      name: 'Name: Name',
    }),
  );
  const input = await choose(user, 'Alpha');
  await user.type(input, 'Beta{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    rateLimitMessage(),
  );
  expect(await screen.findByText('Alpha (#7)')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  await user.click(input);
  await user.click(await screen.findByRole('option', { name: 'Beta (#9)' }));
  expect(screen.getByRole('button', { name: 'Name: Name (2)' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        field: 'brandId',
        value: {
          operator: 'and',
          items: [
            {
              operator: 'or',
              items: [
                { field: 'brandId', value: alpha.id },
                { field: 'brandId', value: beta.id },
              ],
            },
          ],
        },
      },
    ],
  });
});
