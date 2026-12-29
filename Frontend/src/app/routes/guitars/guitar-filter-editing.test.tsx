import { fireEvent, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { serializeFilterTree } from '@/lib/entities/filter-tree';
import {
  guitar,
  json,
  page,
  requestFilters,
  requestUrl,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import type { FilterGroup } from '@/types/entity-filters';

import GuitarDirectoryRoute from './guitars';

function responses() {
  const queries: URL[] = [];
  vi.mocked(globalThis.fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitars') {
      queries.push(url);
      return Promise.resolve(page([guitar]));
    }
    if (url.pathname === '/api/countries')
      return Promise.resolve(json([{ id: 'US', name: 'United States' }]));
    if (url.pathname.endsWith('/lookup'))
      return Promise.resolve(json([{ id: 7, name: 'Maker' }]));
    throw new Error(`Unexpected request: ${url}`);
  });
  return queries;
}

it.each(['20.1250', '1e-', '-'])(
  'resets the unsaved numeric draft %s even when the applied URL is already empty',
  async (raw) => {
    const queries = responses();
    const { router } = renderRoute(
      <GuitarDirectoryRoute />,
      '/guitars',
      '/guitars',
    );
    await screen.findByRole('link', { name: guitar.name });
    const user = userEvent.setup();
    const input = await addNumber(user, 'Scale length (mm)');
    await user.type(input, raw);
    expect(router.state.location.search).toBe('');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(
      screen.queryByRole('group', { name: 'Scale length (mm) filter' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      new URLSearchParams(router.state.location.search).get('filters'),
    ).toBeNull();
    expect(screen.getByRole('link', { name: guitar.name })).toBeVisible();
    expect(queries).toHaveLength(1);
  },
);

function ownedButton(groupName: string, label: string) {
  const group = screen.getByRole('group', { name: groupName });
  return within(group)
    .getAllByRole('button', { name: label })
    .find((button) => button.closest('[role=group]') === group)!;
}

async function addNumber(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) {
  await user.click(ownedButton('Guitar filters', 'Add field'));
  await user.click(screen.getByRole('button', { name: 'Dimensions' }));
  await user.click(screen.getByRole('button', { name: label }));
  return screen.getByRole('textbox', { name: label });
}

it('updates a fresh numeric predicate live, changes its comparison and finishes with Enter without submitting Search', async () => {
  const queries = responses();
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars?n=model',
    '/guitars',
  );
  await screen.findByRole('link', { name: guitar.name });
  const user = userEvent.setup();
  const input = await addNumber(user, 'Number of frets');
  await user.type(input, '20');
  expect(
    screen.getByRole('button', { name: 'Number of frets: 20' }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Number of frets condition' }),
  );
  await user.click(screen.getByRole('radio', { name: '> (Greater than)' }));
  expect(screen.getByRole('textbox', { name: 'Number of frets' })).toBe(input);
  expect(input).toHaveValue('20');
  await user.click(input);
  await user.keyboard('{Enter}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Number of frets condition' }),
  ).toHaveFocus();
  expect(router.state.location.search).toBe('?n=model');
  expect(queries).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await waitFor(() => expect(queries).toHaveLength(2));
  expect(requestFilters(queries[1]!.searchParams)).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'and',
        fieldset: 'dimensions',
        items: [{ field: 'numberOfFrets', value: 20, comparison: 'gt' }],
      },
    ],
  });
});

it('preserves raw precision and intermediate input, rejects invalid Search explicitly and recovers without an old-value query', async () => {
  const queries = responses();
  const initial: FilterGroup = {
    operator: 'and',
    items: [{ field: 'tunerGearRatio', value: 18.5, comparison: 'gte' }],
  };
  const saved = `?filters=${serializeFilterTree(initial)}`;
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars${saved}`,
    '/guitars',
  );
  await screen.findByRole('link', { name: guitar.name });
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Tuner gear ratio: ≥ 18.5' }),
  );
  let input = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Tuner gear ratio',
  });
  await user.clear(input);
  await user.type(input, '20.1250');
  expect(input).toHaveValue('20.1250');
  input.setSelectionRange(3, 3);
  await user.keyboard('7');
  expect(input).toHaveValue('20.71250');
  expect(input.selectionStart).toBe(4);
  await user.clear(input);
  await user.type(input, '1e-');
  expect(
    within(screen.getByRole('dialog')).getByRole('alert'),
  ).toHaveTextContent('Invalid value for the Tuner gear ratio filter.');
  await user.click(screen.getByRole('heading', { name: 'Guitars' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(router.state.location.search).toBe(saved);
  expect(queries).toHaveLength(1);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Invalid value for the Tuner gear ratio filter.',
  );
  expect(
    screen.queryByRole('link', { name: guitar.name }),
  ).not.toBeInTheDocument();
  await user.click(
    screen.getByRole('button', { name: 'Tuner gear ratio: ≥ 1' }),
  );
  input = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Tuner gear ratio',
  });
  expect(input).toHaveValue('1e-');
  await user.clear(input);
  await user.type(input, '21.2500');
  await user.keyboard('{Enter}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(queries).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await waitFor(() => expect(queries).toHaveLength(2));
  expect(requestFilters(queries[1]!.searchParams)).toEqual({
    operator: 'and',
    items: [{ field: 'tunerGearRatio', value: 21.25, comparison: 'gte' }],
  });
});

it('uses separate interactive country and value controls and keeps their matching choice on the same predicate', async () => {
  responses();
  const initial: FilterGroup = {
    operator: 'and',
    items: [{ field: 'countryId', value: 'US' }],
  };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree(initial)}`,
    '/guitars',
  );
  const user = userEvent.setup();
  expect(
    await screen.findByRole('button', { name: 'Made in: United States' }),
  ).toHaveTextContent('United States');
  await user.click(screen.getByRole('button', { name: 'Made in condition' }));
  await user.click(
    screen.getByRole('radio', {
      name: 'OR (Does not match any selected value)',
    }),
  );
  expect(screen.getByRole('checkbox', { name: 'United States' })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [{ field: 'countryId', value: 'US', comparison: 'ne' }],
  });
});

it('clears numeric predicates live and allows the outside Search click to apply the latest comparison and value', async () => {
  const queries = responses();
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars',
    '/guitars',
  );
  await screen.findByRole('link', { name: guitar.name });
  const user = userEvent.setup();
  const input = await addNumber(user, 'Number of frets');
  await user.type(input, '20');
  await user.click(
    screen.getByRole('button', { name: 'Number of frets comparison' }),
  );
  await user.click(screen.getByRole('radio', { name: '> (Greater than)' }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();
  await waitFor(() => expect(queries).toHaveLength(2));
  expect(requestFilters(queries[1]!.searchParams).items[0]).toEqual({
    operator: 'and',
    fieldset: 'dimensions',
    items: [{ field: 'numberOfFrets', value: 20, comparison: 'gt' }],
  });
  await user.click(
    screen.getByRole('button', { name: 'Number of frets: > 20' }),
  );
  await user.clear(screen.getByRole('textbox', { name: 'Number of frets' }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await waitFor(() =>
    expect(
      new URLSearchParams(router.state.location.search).has('filters'),
    ).toBe(false),
  );
});

it('edits the profile operator as a real control while keeping raw compound trait drafts and their Apply boundary', async () => {
  const queries = responses();
  const initial: FilterGroup = {
    operator: 'and',
    items: [
      {
        field: 'soundProfile',
        value: {
          operator: 'and',
          traits: [{ trait: 'tone', lower: 4, upper: 6 }],
        },
      },
    ],
  };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree(initial)}`,
    '/guitars',
  );
  await screen.findByRole('link', { name: guitar.name });
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  const popup = screen.getByRole('dialog');
  const lower = within(popup).getByRole('textbox', { name: 'Tone min.' });
  fireEvent.change(lower, { target: { value: '-1.230' } });
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Sound Profile operator' }),
    'or',
  );
  expect(screen.getByRole('dialog')).toBe(popup);
  expect(lower).toHaveValue('-1.230');
  expect(within(popup).getByRole('button', { name: 'OR' })).toBeVisible();
  await user.click(screen.getByRole('heading', { name: 'Guitars' }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await waitFor(() => expect(queries).toHaveLength(2));
  const expected: FilterGroup = {
    operator: 'and',
    items: [
      {
        field: 'soundProfile',
        value: {
          operator: 'or',
          traits: [{ trait: 'tone', lower: 4, upper: 6 }],
        },
      },
    ],
  };
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual(expected);
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile condition' }),
  );
  expect(screen.getByRole('textbox', { name: 'Tone min.' })).toHaveValue(
    '-1.230',
  );
});

it.each([
  { label: 'Brand', field: 'brandId' },
  { label: 'Luthier', field: 'luthierId' },
])(
  'wraps, combines, reloads, unwraps and deletes the default $label scope without duplicating its initialization',
  async ({ label, field }) => {
    responses();
    const user = userEvent.setup();
    const { router, unmount } = renderRoute(
      <GuitarDirectoryRoute />,
      '/guitars',
      '/guitars',
    );
    let scope = screen.getByRole('group', { name: label });
    await user.click(within(scope).getByRole('button', { name: 'Name: Name' }));
    await user.type(
      screen.getByRole('combobox', { name: 'Name' }),
      'Maker{Enter}',
    );
    await user.click(await screen.findByRole('option', { name: 'Maker (#7)' }));
    await user.click(screen.getByRole('button', { name: 'Close name filter' }));
    await user.click(
      within(scope).getByRole('button', { name: `Group ${label} filter` }),
    );
    const wrapper = screen.getByRole('group', { name: 'Filter subgroup' });
    const operator = within(wrapper)
      .getAllByRole('combobox', { name: 'Group operator' })
      .find((input) => input.closest('[role=group]') === wrapper)!;
    await user.selectOptions(operator, 'and');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const condition = {
      field,
      value: { operator: 'and' as const, items: [{ field, value: 7 }] },
    };
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      operator: 'and',
      items: [{ operator: 'and', items: [condition] }],
    });
    const saved = `/guitars${router.state.location.search}`;
    unmount();
    let reloaded = renderRoute(<GuitarDirectoryRoute />, saved, '/guitars');
    expect(screen.getAllByRole('group', { name: label })).toHaveLength(1);
    scope = screen.getByRole('group', { name: label });
    await user.click(
      within(scope).getByRole('button', { name: `Ungroup ${label} filter` }),
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      requestFilters(
        new URLSearchParams(reloaded.router.state.location.search),
      ),
    ).toEqual({ operator: 'and', items: [condition] });
    await user.click(
      await screen.findByRole('button', { name: 'Name: Maker' }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Group Name filter',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const identityWrapped = `/guitars${reloaded.router.state.location.search}`;
    reloaded.unmount();
    reloaded = renderRoute(
      <GuitarDirectoryRoute />,
      identityWrapped,
      '/guitars',
    );
    scope = screen.getByRole('group', { name: label });
    expect(
      within(scope).getAllByRole('group', { name: 'Name filter' }),
    ).toHaveLength(1);
    await user.click(
      await within(scope).findByRole('button', { name: 'Name: Maker' }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Ungroup Name filter',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      requestFilters(
        new URLSearchParams(reloaded.router.state.location.search),
      ),
    ).toEqual({ operator: 'and', items: [condition] });
    scope = screen.getByRole('group', { name: label });
    await user.click(
      within(scope).getByRole('button', { name: `Remove ${label} filter` }),
    );
    expect(
      screen.queryByRole('group', { name: label }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      new URLSearchParams(reloaded.router.state.location.search).has('filters'),
    ).toBe(false);
    reloaded.unmount();
    renderRoute(<GuitarDirectoryRoute />, '/guitars', '/guitars');
    scope = screen.getByRole('group', { name: label });
    expect(
      within(scope).getByRole('button', { name: 'Name: Name' }),
    ).toBeVisible();
  },
);
