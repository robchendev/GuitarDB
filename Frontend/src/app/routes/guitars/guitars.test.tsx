import { act, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { DEFAULT_SOUND_PROFILE_MINIMUM_ANSWERS } from '@/config/constants';
import { ownPreferenceKey } from '@/features/users/api/get-sound-profile-preference';
import { queryClient } from '@/lib/react-query';
import { emptySoundProfile } from '@/lib/sound-profile/values';
import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  json,
  page,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import GuitarDirectoryRoute from './guitars';

async function openPreferences(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add field' }));
  await user.click(screen.getByRole('button', { name: 'Sound Profile' }));
  return within(screen.getByRole('dialog', { name: 'Sound Profile' }));
}

it('uses owner-private preferences only on request and preserves the latest minima, operator and Search boundary', async () => {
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
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Tone' }),
  ).not.toBeChecked();
  expect(preferenceReads).toBe(0);
  await user.click(dialog.getByRole('checkbox', { name: 'Filter Tone' }));
  await user.click(dialog.getByRole('button', { name: 'AND' }));
  await user.click(dialog.getByRole('button', { name: 'Use my preferences' }));
  expect(
    dialog.getByRole('button', { name: 'Use my preferences' }),
  ).toBeDisabled();
  expect(dialog.getByRole('status')).toHaveTextContent(
    'Loading your sound profile preference...',
  );
  const minimum = dialog.getByRole('textbox', { name: 'Tone min. votes' });
  await user.clear(minimum);
  await user.type(minimum, '7');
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
  expect(dialog.getByRole('textbox', { name: 'Tone min' })).toHaveValue('-5');
  expect(dialog.getByRole('textbox', { name: 'Tone max' })).toHaveValue('-4');
  expect(dialog.getByRole('textbox', { name: 'Attack min' })).toHaveValue('4');
  expect(dialog.getByRole('textbox', { name: 'Attack max' })).toHaveValue('5');
  expect(dialog.getByRole('textbox', { name: 'Tone min. votes' })).toHaveValue(
    '7',
  );
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Fullness' }),
  ).not.toBeChecked();
  expect(dialog.getByRole('button', { name: 'OR' })).toBeInTheDocument();
  expect(directoryReads).toBe(1);
  await user.click(dialog.getByRole('button', { name: 'Close' }));
  dialog = await openPreferences(user);
  expect(dialog.getByRole('textbox', { name: 'Tone max' })).toHaveValue('-4');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(router.state.location.search).toBe('');
  expect(directoryReads).toBe(1);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const filters: unknown = JSON.parse(
    new URLSearchParams(router.state.location.search).get('filters') ?? '{}',
  );
  expect(filters).toEqual({
    operator: 'and',
    items: [
      {
        field: 'soundProfile',
        value: {
          operator: 'or',
          traits: [
            { trait: 'tone', lower: 0, upper: 1, minimumAnswers: 7 },
            { trait: 'sustain', lower: 4, upper: 6, minimumAnswers: 7 },
            { trait: 'attack', lower: 9, upper: 10, minimumAnswers: 7 },
          ],
        },
      },
    ],
  });
  expect(preferenceReads).toBe(1);
  await waitFor(() => expect(directoryReads).toBe(2));
});

it('reuses available owner data and starts a separate new filter blank with editable default minima', async () => {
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
  expect(dialog.getByRole('textbox', { name: 'Tone min' })).toHaveValue('4');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  dialog = await openPreferences(user);
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Tone' }),
  ).not.toBeChecked();
  expect(dialog.getByRole('textbox', { name: 'Tone min. votes' })).toHaveValue(
    String(DEFAULT_SOUND_PROFILE_MINIMUM_ANSWERS),
  );
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled();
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
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Tone' }),
  ).not.toBeChecked();
  expect(reads).toBe(2);
});

it('hides owner preference access from anonymous filtering and leaves the new dialog blank', async () => {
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
  expect(
    dialog.getByRole('checkbox', { name: 'Filter Tone' }),
  ).not.toBeChecked();
  expect(fetch).toHaveBeenCalledTimes(1);
});
