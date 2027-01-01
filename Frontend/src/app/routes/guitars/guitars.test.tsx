import { act, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ownPreferenceKey } from '@/features/users/api/get-sound-profile-preference';
import { queryClient } from '@/lib/react-query';
import { emptySoundProfile } from '@/lib/sound-profile/values';
import { setCurrentUser } from '@/stores/session';
import type { FilterGroup } from '@/types/entity-filters';
import { FingerboardRadiusType } from '@/features/guitars/types/specifications';
import { guitarFilterFieldsets } from '@/features/guitars/config/guitar-filters';
import { serializeFilterTree } from '@/lib/entities/filter-tree';
import {
  deferred,
  json,
  page,
  requestUrl,
  requestFilters,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import GuitarDirectoryRoute from './guitars';
import GuitaristDirectoryRoute from '../guitarists/guitarists';

it('opens and edits a supported category predicate independently of the current picker offerings', async () => {
  vi.mocked(globalThis.fetch).mockResolvedValue(page([]));
  const tree: FilterGroup = {
    operator: 'and',
    fieldset: 'body',
    items: [{ field: 'reviewCount', value: 0, comparison: 'gte' }],
  };
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    `/guitars?${new URLSearchParams({ filters: serializeFilterTree(tree) })}`,
    '/guitars',
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Review count: ≥ 0' }));
  const input = screen.getByRole('textbox', { name: 'Review count' });
  await user.clear(input);
  await user.type(input, '2');
  await user.keyboard('{Enter}');
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    fieldset: 'body',
    items: [{ field: 'reviewCount', value: 2, comparison: 'gte' }],
  });
});

it('defaults handedness to equality and edits the described choice with focus and URL round trips', async () => {
  vi.mocked(globalThis.fetch).mockResolvedValue(page([]));
  const { router, unmount } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars',
    '/guitars',
  );
  const user = userEvent.setup();
  const root = screen.getByRole('group', { name: 'Guitar filters' });
  await user.click(
    within(root)
      .getAllByRole('button', { name: 'Add field' })
      .find((button) => button.closest('[role=group]') === root)!,
  );
  await user.click(screen.getByRole('button', { name: 'Body' }));
  await user.click(screen.getByRole('button', { name: 'Left handed' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const trigger = screen.getByRole('button', {
    name: 'Left-handed: Left-handed',
  });
  expect(trigger).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'and',
        fieldset: 'body',
        items: [{ field: 'isLeftHanded', value: true }],
      },
    ],
  });
  await user.click(trigger);
  expect(
    screen
      .getAllByRole('radio')
      .map((choice) => choice.getAttribute('aria-label')),
  ).toEqual(['= (Equal to)', '≠ (Not equal to)']);
  expect(screen.getByRole('radio', { name: '= (Equal to)' })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: '≠ (Not equal to)' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'and',
        fieldset: 'body',
        items: [{ field: 'isLeftHanded', value: false }],
      },
    ],
  });
  const saved = `/guitars${router.state.location.search}`;
  unmount();
  renderRoute(<GuitarDirectoryRoute />, saved, '/guitars');
  await user.click(
    screen.getByRole('button', { name: 'Left-handed: ≠ Left-handed' }),
  );
  expect(screen.getByRole('radio', { name: '≠ (Not equal to)' })).toBeChecked();
});

it.each([false, true])(
  'persists independent Neck categories%s through search, exclusion and reload',
  async (linked) => {
    vi.mocked(globalThis.fetch).mockResolvedValue(page([]));
    const path = linked ? '/guitarists' : '/guitars';
    const element = linked ? (
      <GuitaristDirectoryRoute />
    ) : (
      <GuitarDirectoryRoute />
    );
    const { router, unmount } = renderRoute(element, path, path);
    const user = userEvent.setup();
    const root = screen.getByRole('group', {
      name: linked ? 'Guitarist filters' : 'Guitar filters',
    });
    await user.click(
      within(root)
        .getAllByRole('button', { name: 'Add field' })
        .find((button) => button.closest('[role=group]') === root)!,
    );
    if (linked)
      await user.click(screen.getByRole('button', { name: 'Linked guitar' }));
    await user.click(
      screen.getByRole('button', { name: 'Neck and fingerboard' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Fingerboard radius type' }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Flat' }));
    await user.click(screen.getByRole('button', { name: 'Close Add field' }));
    const parent = linked
      ? screen.getByRole('group', { name: 'Linked guitar' })
      : root;
    await user.click(
      within(parent)
        .getAllByRole('button', { name: 'Add field' })
        .find((button) => button.closest('[role=group]') === parent)!,
    );
    await user.click(
      screen.getByRole('button', { name: 'Neck and fingerboard' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Fingerboard radius type' }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Constant' }));
    await user.click(screen.getByRole('button', { name: 'Close Add field' }));
    const necks = screen.getAllByRole('group', {
      name: 'Neck and fingerboard',
    });
    await user.click(
      within(necks[0]!).getByRole('button', {
        name: 'Neck and fingerboard: Neck and fingerboard',
      }),
    );
    await user.click(
      screen.getByRole('radio', {
        name: "Doesn't match these neck and fingerboard filters.",
      }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const categories: FilterGroup[] = [
      {
        operator: 'and',
        fieldset: 'neck',
        excluded: true,
        items: [
          { field: 'fingerboardRadiusType', value: FingerboardRadiusType.Flat },
        ],
      },
      {
        operator: 'and',
        fieldset: 'neck',
        items: [
          {
            field: 'fingerboardRadiusType',
            value: FingerboardRadiusType.Constant,
          },
        ],
      },
    ];
    const expected: FilterGroup = {
      operator: 'and',
      items: linked
        ? [{ field: 'guitarId', value: { operator: 'and', items: categories } }]
        : categories,
    };
    expect(router.state.location.search).toBe('');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      requestFilters(new URLSearchParams(router.state.location.search)),
    ).toEqual(expected);
    const saved = `${path}?${new URLSearchParams({ filters: serializeFilterTree(expected) })}`;
    unmount();
    renderRoute(element, saved, path);
    const fieldset = guitarFilterFieldsets.neck!;
    const restoredNecks = screen.getAllByRole('group', {
      name: fieldset.label,
    });
    expect(restoredNecks).toHaveLength(2);
    for (const [index, matching] of [
      fieldset.matchLabels.negative,
      fieldset.matchLabels.positive,
    ].entries()) {
      const neck = within(restoredNecks[index]!);
      expect(
        neck.getByRole('combobox', { name: 'Group operator' }),
      ).toHaveValue('and');
      await user.click(
        neck.getByRole('button', {
          name: (name) => name.startsWith(`${fieldset.label}:`),
        }),
      );
      expect(screen.getByRole('radio', { name: matching })).toBeChecked();
      await user.keyboard('{Escape}');
    }
    await user.click(
      screen.getByRole('button', { name: 'Fingerboard radius type: Flat' }),
    );
    expect(screen.getByRole('checkbox', { name: 'Flat' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Constant' }),
    ).not.toBeChecked();
  },
);

async function openPreferences(user: ReturnType<typeof userEvent.setup>) {
  const existing = screen.queryByRole('dialog', { name: 'Sound Profile' });
  if (existing)
    await user.click(within(existing).getByRole('button', { name: 'Close' }));
  const root = screen.getByRole('group', { name: 'Guitar filters' });
  await user.click(
    within(root)
      .getAllByRole('button', { name: 'Add field' })
      .find((button) => button.closest('[role=group]') === root)!,
  );
  await user.click(screen.getByRole('button', { name: 'Sound Profile' }));
  return within(screen.getByRole('dialog', { name: 'Sound Profile' }));
}

it('applies owner-private preferences within a guitarist linked-guitar scope on Search', async () => {
  const owner = sessionUser();
  setCurrentUser(owner);
  let preferenceReads = 0;
  vi.mocked(globalThis.fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitarists')
      return Promise.resolve(page([]));
    if (url.pathname === '/api/account/sound-profile-preference') {
      preferenceReads++;
      expect(new Headers(options?.headers).get('Authorization')).toBe(
        `Bearer ${owner.token}`,
      );
      return Promise.resolve(
        json({
          preference: {
            traits: { ...emptySoundProfile, tone: 10 },
            isPrivate: true,
          },
        }),
      );
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  const { router } = renderRoute(
    <GuitaristDirectoryRoute />,
    '/guitarists',
    '/guitarists',
  );
  await screen.findByText('No guitarists found.');
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Linked guitar' }));
  await user.click(screen.getByRole('button', { name: 'Sound Profile' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(preferenceReads).toBe(0);
  await user.click(dialog.getByRole('button', { name: 'Use my preferences' }));
  await waitFor(() =>
    expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('4'),
  );
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('5');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(router.state.location.search).toBe('');
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        field: 'guitarId',
        value: {
          operator: 'and',
          items: [
            {
              field: 'soundProfile',
              value: {
                operator: 'and',
                traits: [{ trait: 'tone', lower: 9, upper: 10 }],
              },
            },
          ],
        },
      },
    ],
  });
  expect(preferenceReads).toBe(1);
});

it('uses owner-private preferences only on request and preserves the operator and Search boundary', async () => {
  const owner = sessionUser();
  setCurrentUser(owner);
  const user = userEvent.setup();
  const pending = deferred<Response>();
  let preferenceReads = 0;
  let directoryReads = 0;
  vi.mocked(globalThis.fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitars') {
      directoryReads++;
      return Promise.resolve(page([]));
    }
    if (url.pathname === '/api/account/sound-profile-preference') {
      preferenceReads++;
      expect(options?.method ?? 'GET').toBe('GET');
      expect(new Headers(options?.headers).get('Authorization')).toBe(
        `Bearer ${owner.token}`,
      );
      return pending.promise;
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  const { router } = renderRoute(
    <GuitarDirectoryRoute />,
    '/guitars',
    '/guitars',
  );
  await screen.findByText('No guitars found.');
  let dialog = await openPreferences(user);
  expect(dialog.getByRole('checkbox', { name: 'Filter Tone' })).toBeChecked();
  expect(preferenceReads).toBe(0);
  await user.click(dialog.getByRole('button', { name: 'AND' }));
  await user.click(dialog.getByRole('button', { name: 'Use my preferences' }));
  expect(
    dialog.getByRole('button', { name: 'Use my preferences' }),
  ).toBeDisabled();
  expect(dialog.getByRole('status')).toHaveTextContent(
    'Loading your sound profile preference...',
  );
  await act(async () => {
    pending.resolve(
      json({
        preference: {
          traits: { ...emptySoundProfile, tone: 0, sustain: 5, attack: 10 },
          isPrivate: true,
        },
      }),
    );
    await pending.promise;
  });
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('-5');
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('-4');
  expect(dialog.getByRole('textbox', { name: 'Attack min.' })).toHaveValue('4');
  expect(dialog.getByRole('textbox', { name: 'Attack max.' })).toHaveValue('5');
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Fullness' }),
  ).not.toBeChecked();
  expect(dialog.getByRole('button', { name: 'OR' })).toBeInTheDocument();
  expect(directoryReads).toBe(1);
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  await user.click(
    screen.getByRole('button', { name: 'Sound Profile: Sound Profile' }),
  );
  dialog = within(screen.getByRole('dialog', { name: 'Sound Profile' }));
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('-4');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(router.state.location.search).toBe('');
  expect(directoryReads).toBe(1);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const filters = requestFilters(
    new URLSearchParams(router.state.location.search),
  );
  expect(filters).toEqual({
    operator: 'and',
    items: [
      {
        field: 'soundProfile',
        value: {
          operator: 'or',
          traits: [
            { trait: 'tone', lower: 0, upper: 1 },
            { trait: 'sustain', lower: 4, upper: 6 },
            { trait: 'attack', lower: 9, upper: 10 },
          ],
        },
      },
    ],
  });
  expect(preferenceReads).toBe(1);
  await waitFor(() => expect(directoryReads).toBe(2));
});

it('reuses available owner data and starts a separate new filter with fresh full ranges', async () => {
  const owner = sessionUser();
  setCurrentUser(owner);
  queryClient.setQueryData(ownPreferenceKey(owner.id), {
    preference: {
      traits: { ...emptySoundProfile, tone: 10 },
      isPrivate: true,
    },
  });
  const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitars')
      return Promise.resolve(page([]));
    throw new Error(`Unexpected request: ${url}`);
  });
  renderRoute(<GuitarDirectoryRoute />, '/guitars', '/guitars');
  await screen.findByText('No guitars found.');
  const user = userEvent.setup();
  let dialog = await openPreferences(user);
  await user.click(dialog.getByRole('button', { name: 'Use my preferences' }));
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('4');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  dialog = await openPreferences(user);
  expect(dialog.getByRole('checkbox', { name: 'Filter Tone' })).toBeChecked();
  expect(dialog.getByRole('textbox', { name: 'Tone min.' })).toHaveValue('-5');
  expect(dialog.getByRole('textbox', { name: 'Tone max.' })).toHaveValue('5');
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('shows preference read errors, retries explicitly and disables the shortcut when no preference is saved', async () => {
  setCurrentUser(sessionUser());
  let reads = 0;
  vi.mocked(globalThis.fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitars')
      return Promise.resolve(page([]));
    if (url.pathname === '/api/account/sound-profile-preference')
      return Promise.resolve(
        ++reads === 1
          ? json('Preference unavailable', 400)
          : json({ preference: null }),
      );
    throw new Error(`Unexpected request: ${url}`);
  });
  renderRoute(<GuitarDirectoryRoute />, '/guitars', '/guitars');
  await screen.findByText('No guitars found.');
  const user = userEvent.setup();
  const dialog = await openPreferences(user);
  await user.click(dialog.getByRole('button', { name: 'Use my preferences' }));
  expect(await dialog.findByRole('alert')).toHaveTextContent(
    'Preference unavailable',
  );
  await user.click(dialog.getByRole('button', { name: 'Try again' }));
  expect(
    dialog.getByRole('button', { name: 'Use my preferences' }),
  ).toBeDisabled();
  expect(dialog.getByRole('checkbox', { name: 'Filter Tone' })).toBeChecked();
  expect(reads).toBe(2);
});

it('uses fresh defaults without owner preference access for anonymous filtering', async () => {
  const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitars')
      return Promise.resolve(page([]));
    throw new Error(`Unexpected request: ${url}`);
  });
  renderRoute(<GuitarDirectoryRoute />, '/guitars', '/guitars');
  await screen.findByText('No guitars found.');
  const dialog = await openPreferences(userEvent.setup());
  expect(
    dialog.queryByRole('button', { name: 'Use my preferences' }),
  ).not.toBeInTheDocument();
  expect(dialog.getByRole('checkbox', { name: 'Filter Tone' })).toBeChecked();
  expect(fetch).toHaveBeenCalledTimes(1);
});
