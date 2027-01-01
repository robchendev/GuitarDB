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
import type {
  FilterGroup,
  ScalarFilterCondition,
} from '@/types/entity-filters';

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
    expect(
      new URLSearchParams(router.state.location.search).get('filters'),
    ).toBeNull();
    expect(screen.getByRole('link', { name: guitar.name })).toBeVisible();
    expect(queries).toHaveLength(1);
  },
);

it.each(['650.000', '650e'])(
  'restores default search parameters and submits them after the unsaved draft %s',
  async (raw) => {
    const queries: URL[] = [];
    vi.mocked(fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      queries.push(url);
      const currentPage = Number(url.searchParams.get('page'));
      const size = Number(url.searchParams.get('pageSize'));
      return Promise.resolve(
        page(
          [
            {
              ...guitar,
              name:
                url.searchParams.has('filters') || url.searchParams.has('name')
                  ? 'Applied guitar'
                  : 'Default guitar',
            },
          ],
          currentPage,
          size,
          currentPage * size,
        ),
      );
    });
    const initial: FilterGroup = {
      operator: 'or',
      items: [{ field: 'scaleLength', value: 648 }],
    };
    const { router } = renderRoute(
      <GuitarDirectoryRoute />,
      `/guitars?${new URLSearchParams({
        n: 'Applied',
        p: '2',
        s: '5',
        sort: 'popularity',
        filters: serializeFilterTree(initial),
      })}`,
      '/guitars',
    );
    await screen.findByRole('link', { name: 'Applied guitar' });
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Scale length (mm): 648' }),
    );
    const input = screen.getByRole('textbox', { name: 'Scale length (mm)' });
    await user.clear(input);
    await user.type(input, raw);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(
      Object.fromEntries(new URLSearchParams(router.state.location.search)),
    ).toEqual({ p: '1' });
    expect(
      await screen.findByRole('link', { name: 'Default guitar' }),
    ).toBeVisible();
    expect(Object.fromEntries(queries.at(-1)!.searchParams)).toEqual({
      page: '1',
      pageSize: '20',
      sort: 'newest',
    });
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('');
    expect(
      screen.queryByRole('group', { name: 'Scale length (mm) filter' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Guitar filters' })).getByRole(
        'combobox',
        { name: 'Group operator' },
      ),
    ).toHaveValue('and');
  },
);

it('restores defaults and submits a valid search from an invalid saved filter URL', async () => {
  const queries = responses();
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars?filters=invalid&n=Applied&p=2&s=5&sort=popularity',
    '/guitars',
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The filters in this URL are invalid.',
  );
  expect(queries).toHaveLength(0);
  await userEvent.setup().click(screen.getByRole('button', { name: 'Reset' }));
  expect(
    Object.fromEntries(new URLSearchParams(router.state.location.search)),
  ).toEqual({ p: '1' });
  expect(await screen.findByRole('link', { name: guitar.name })).toBeVisible();
  expect(Object.fromEntries(queries.at(-1)!.searchParams)).toEqual({
    page: '1',
    pageSize: '20',
    sort: 'newest',
  });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

function ownedButton(groupName: string, label: string) {
  const group = screen.getByRole('group', { name: groupName });
  return within(group)
    .getAllByRole('button', { name: label })
    .find((button) => button.closest('[role=group]') === group)!;
}

it.each([
  {
    field: 'scaleLength',
    label: 'Scale length (mm)',
    lower: 640,
    comparison: 'gt',
    upper: 620,
  },
  {
    field: 'reviewCount',
    label: 'Review count',
    lower: 3,
    comparison: 'gte',
    upper: 10,
  },
] as const)(
  'adds, combines and reloads same-field comparisons for $label without submitting intermediate edits',
  async ({ field, label, lower, comparison, upper }) => {
    const queries = responses();
    const initial: ScalarFilterCondition = { field, value: lower, comparison };
    const { router, unmount } = renderRoute(
      <GuitarDirectoryRoute />,
      `/guitars?filters=${serializeFilterTree({ operator: 'and', items: [initial] })}`,
      '/guitars',
    );
    await screen.findByRole('link', { name: guitar.name });
    const user = userEvent.setup();
    await user.click(ownedButton(`${label} filter`, 'Add field'));
    const popup = screen.getByRole('dialog', { name: `${label} comparison` });
    await user.click(ownedButton(`${label} filter`, 'Add field'));
    expect(screen.getByRole('dialog')).toBe(popup);
    await user.click(
      within(popup).getByRole('radio', {
        name: '≤ (Less than or equal to)',
      }),
    );
    const input = within(popup).getByRole('textbox', { name: label });
    await user.type(input, String(upper));
    await user.click(ownedButton(`${label} filter`, 'Add field'));
    expect(screen.getByRole('dialog')).toBe(popup);
    expect(input).toHaveValue(String(upper));
    expect(
      within(
        screen.getByRole('group', { name: `${label} filter` }),
      ).getAllByRole('group', { name: `${label} comparison` }),
    ).toHaveLength(2);
    expect(queries).toHaveLength(1);
    await user.click(input);
    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('button', { name: `${label}: ≤ ${upper}` }),
    ).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(queries).toHaveLength(2));
    const range: FilterGroup = {
      operator: 'and',
      items: [initial, { field, value: upper, comparison: 'lte' }],
    };
    expect(requestFilters(queries[1]!.searchParams)).toEqual({
      operator: 'and',
      items: [range],
    });
    await user.selectOptions(
      within(screen.getByRole('group', { name: `${label} filter` })).getByRole(
        'combobox',
        { name: 'Group operator' },
      ),
      'or',
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(queries).toHaveLength(3));
    expect(requestFilters(queries[2]!.searchParams)).toEqual({
      operator: 'and',
      items: [{ ...range, operator: 'or' }],
    });
    const saved = `/guitars${router.state.location.search}`;
    unmount();
    renderRoute(<GuitarDirectoryRoute />, saved, '/guitars');
    const restored = screen.getByRole('group', { name: `${label} filter` });
    expect(
      within(restored).getByRole('combobox', { name: 'Group operator' }),
    ).toHaveValue('or');
    await user.click(
      within(restored).getByRole('button', { name: `${label}: ≤ ${upper}` }),
    );
    expect(screen.getByRole('textbox', { name: label })).toHaveValue(
      String(upper),
    );
  },
);

it('preserves independent numeric fields and explicit singleton wrappers while restoring homogeneous logical children', async () => {
  responses();
  const first: FilterGroup = {
    operator: 'or',
    items: [{ field: 'scaleLength', value: 640, comparison: 'gt' }],
  };
  const second: ScalarFilterCondition = { field: 'scaleLength', value: 648 };
  const range: FilterGroup = {
    operator: 'or',
    items: [
      { field: 'scaleLength', value: 650, comparison: 'gt' },
      {
        operator: 'and',
        items: [
          { field: 'scaleLength', value: 640, comparison: 'gte' },
          { field: 'scaleLength', value: 700, comparison: 'lte' },
        ],
      },
    ],
  };
  const initial: FilterGroup = {
    operator: 'and',
    items: [first, second, range],
  };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree(initial)}`,
    '/guitars',
  );
  const user = userEvent.setup();
  const owners = screen.getAllByRole('group', {
    name: 'Scale length (mm) filter',
  });
  expect(owners).toHaveLength(3);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual(initial);
  await user.click(
    within(owners[2]!).getByRole('button', {
      name: 'Scale length (mm) condition',
    }),
  );
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Remove Scale length (mm) filter',
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({ operator: 'and', items: [first, second] });
});

it('keeps the selected inequality mode when an empty numeric comparison is filled and cleared after reload', async () => {
  responses();
  const first: ScalarFilterCondition = {
    field: 'scaleLength',
    value: 640,
    comparison: 'gt',
  };
  const { router, unmount } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree({ operator: 'and', items: [first] })}`,
    '/guitars',
  );
  const user = userEvent.setup();
  await user.click(ownedButton('Scale length (mm) filter', 'Add field'));
  await user.click(screen.getByRole('radio', { name: '≠ (Not equal to)' }));
  expect(
    screen.getByRole('button', { name: 'Scale length (mm): ≠' }),
  ).toBeVisible();
  await user.type(
    screen.getByRole('textbox', { name: 'Scale length (mm)' }),
    '650',
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const range: FilterGroup = {
    operator: 'and',
    items: [first, { field: 'scaleLength', value: 650, comparison: 'ne' }],
  };
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({ operator: 'and', items: [range] });
  const saved = `/guitars${router.state.location.search}`;
  unmount();
  const restored = renderRoute(<GuitarDirectoryRoute />, saved, '/guitars');
  await user.click(
    screen.getByRole('button', { name: 'Scale length (mm): ≠ 650' }),
  );
  const input = screen.getByRole('textbox', { name: 'Scale length (mm)' });
  await user.clear(input);
  expect(
    screen.getByRole('button', { name: 'Scale length (mm): ≠' }),
  ).toBeVisible();
  await user.type(input, '651');
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(restored.router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        ...range,
        items: [first, { field: 'scaleLength', value: 651, comparison: 'ne' }],
      },
    ],
  });
});

it('wraps and lifts numeric owners and comparisons without losing their raw drafts or standalone controls', async () => {
  responses();
  const lower: ScalarFilterCondition = {
    field: 'scaleLength',
    value: 640,
    comparison: 'gt',
  };
  const upper: ScalarFilterCondition = {
    field: 'scaleLength',
    value: 700,
    comparison: 'lte',
  };
  const range: FilterGroup = { operator: 'and', items: [lower, upper] };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?filters=${serializeFilterTree({ operator: 'and', items: [range] })}`,
    '/guitars',
  );
  const user = userEvent.setup();
  const applied = () =>
    requestFilters(new URLSearchParams(router.state.location.search));
  await user.click(
    screen.getByRole('button', { name: 'Scale length (mm) condition' }),
  );
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Group Scale length (mm) filter',
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(applied()).toEqual({
    operator: 'and',
    items: [{ operator: 'or', items: [range] }],
  });
  await user.click(
    screen.getByRole('button', { name: 'Scale length (mm) condition' }),
  );
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Ungroup Scale length (mm) filter',
    }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Scale length (mm): ≤ 700' }),
  );
  const input = screen.getByRole('textbox', { name: 'Scale length (mm)' });
  await user.clear(input);
  await user.type(input, '700.000');
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Group Scale length (mm) comparison filter',
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(applied()).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'and',
        items: [lower, { operator: 'or', items: [upper] }],
      },
    ],
  });
  for (let lift = 0; lift < 2; lift++) {
    await user.click(
      screen.getByRole('button', { name: 'Scale length (mm): ≤ 700.000' }),
    );
    expect(
      screen.getByRole('textbox', { name: 'Scale length (mm)' }),
    ).toHaveValue('700.000');
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Ungroup Scale length (mm) comparison filter',
      }),
    );
  }
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(applied()).toEqual({ operator: 'and', items: [lower, upper] });
  const owners = screen.getAllByRole('group', {
    name: 'Scale length (mm) filter',
  });
  expect(owners).toHaveLength(2);
  expect(
    within(owners[1]!).getByRole('button', { name: 'Add field' }),
  ).toBeEnabled();
  await user.click(
    within(owners[0]!).getByRole('button', {
      name: 'Scale length (mm) condition',
    }),
  );
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Remove Scale length (mm) filter',
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(applied()).toEqual({ operator: 'and', items: [upper] });
  await user.click(
    screen.getByRole('button', { name: 'Scale length (mm): ≤ 700.000' }),
  );
  expect(
    screen.getByRole('textbox', { name: 'Scale length (mm)' }),
  ).toHaveValue('700.000');
});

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
  await user.click(screen.getByRole('button', { name: 'Number of frets: 20' }));
  await user.click(
    screen.getByRole('button', { name: 'Number of frets comparison' }),
  );
  await user.click(screen.getByRole('radio', { name: '> (Greater than)' }));
  expect(screen.getByRole('textbox', { name: 'Number of frets' })).toBe(input);
  expect(input).toHaveValue('20');
  await user.click(input);
  await user.keyboard('{Enter}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Number of frets: > 20' }),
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

it('changes country matching from its field label and applies the same predicate', async () => {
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
  expect(
    screen
      .getAllByRole('radio')
      .map((choice) => choice.getAttribute('aria-label')),
  ).toEqual([
    'OR (Matches any selected value)',
    'OR (Does not match any selected value)',
  ]);
  await user.click(
    screen.getByRole('radio', {
      name: 'OR (Does not match any selected value)',
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [{ field: 'countryId', value: 'US', comparison: 'ne' }],
  });
  await user.click(
    screen.getByRole('button', { name: 'Made in: ≠ United States' }),
  );
  expect(screen.getByRole('checkbox', { name: 'United States' })).toBeChecked();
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
      within(scope).getByRole('button', { name: `${label}: ${label}` }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: `Group ${label} filter`,
      }),
    );
    const wrapper = screen.getByRole('group', { name: 'Filter subgroup' });
    await user.click(
      within(wrapper).getByRole('button', { name: 'Group operator' }),
    );
    const operator = within(screen.getByRole('dialog')).getByRole('combobox', {
      name: 'Group operator',
    });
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
      within(scope).getByRole('button', { name: `${label}: ${label}` }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: `Ungroup ${label} filter`,
      }),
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
      within(scope).getByRole('button', { name: `${label}: ${label}` }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: `Remove ${label} filter`,
      }),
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
