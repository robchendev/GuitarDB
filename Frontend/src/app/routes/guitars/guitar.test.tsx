import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { soundProfileKeys } from '@/features/guitars/api/sound-profile-query-keys';
import { soundProfileTraits } from '@/features/guitars/constants/sound-profile-traits';
import {
  emptySoundProfile,
  soundProfileValuesSchema,
  type SoundProfileSummary,
  type SoundProfileVote,
} from '@/features/guitars/types/sound-profile';
import { queryClient } from '@/lib/react-query';
import { getSession, setCurrentUser, signOut } from '@/stores/session';
import {
  deferred,
  guitar,
  json,
  page,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';
import type { User } from '@/types/auth';

import GuitarDetailsRoute from './guitar';
import GuitarReviewsRoute from './reviews';
import GuitarVotesRoute from './votes';

const noRatings = { count: 0, average: null, median: null };
const emptySummary: SoundProfileSummary = {
  tone: noRatings,
  sustain: noRatings,
  attack: noRatings,
  noteSeparation: noRatings,
  overtones: noRatings,
  fullness: noRatings,
  dynamicRange: noRatings,
  acousticVolume: noRatings,
};

function profile(values: Partial<SoundProfileVote> = {}): SoundProfileVote {
  return {
    ...emptySoundProfile,
    userId: 1,
    username: 'Author',
    updatedAt: '2026-12-01T10:00:00Z',
    ...values,
  };
}

function mockApi(
  initialProfiles: SoundProfileVote[] = [],
  users: User[] = getSession().user ? [getSession().user!] : [],
) {
  const state = {
    profiles: initialProfiles,
    summary: emptySummary,
    saveFailures: 0,
    networkOffline: false,
    pendingSave: undefined as Promise<Response> | undefined,
  };
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation(async (input, options) => {
      const url = new URL(requestUrl(input));
      const method = options?.method ?? 'GET';
      const token = new Headers(options?.headers).get('Authorization');
      const actor = users.find((user) => token === `Bearer ${user.token}`);
      const base = '/api/guitars/7/sound-profiles';
      if (url.pathname === '/api/guitars/7') return json(guitar);
      if (url.pathname === `${base}/summary`) return json(state.summary);
      if (url.pathname === base && method === 'GET') {
        const currentPage = Number(url.searchParams.get('page'));
        expect(url.searchParams.get('pageSize')).toBe('10');
        return page(
          state.profiles.slice((currentPage - 1) * 10, currentPage * 10),
          currentPage,
          10,
          state.profiles.length,
        );
      }
      if (url.pathname === `${base}/mine`) {
        if (!actor) return json('Unauthorized', 401);
        if (method === 'GET')
          return json({
            profile:
              state.profiles.find((item) => item.userId === actor.id) ?? null,
          });
        if (method === 'PUT') {
          if (state.networkOffline) throw new TypeError('Network unavailable.');
          if (state.saveFailures-- > 0) return json('Save failed', 500);
          if (state.pendingSave) {
            const response = await state.pendingSave;
            if (!response.ok) return response;
          }
          const values = soundProfileValuesSchema.parse(requestBody(options));
          values.review = values.review?.trim() || null;
          state.profiles = [
            profile({ ...values, userId: actor.id, username: actor.username }),
            ...state.profiles.filter((item) => item.userId !== actor.id),
          ];
          return json(true);
        }
        if (method === 'DELETE') {
          state.profiles = state.profiles.filter(
            (item) => item.userId !== actor.id,
          );
          return new Response(null, { status: 204 });
        }
      }
      if (url.pathname.startsWith(`${base}/`) && method === 'DELETE') {
        if (!actor) return json('Unauthorized', 401);
        const target = Number(url.pathname.split('/').at(-1));
        state.profiles = state.profiles.filter(
          (item) => item.userId !== target,
        );
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${method} ${url.pathname}`);
    });
  return {
    state,
    fetch,
    writes: () =>
      fetch.mock.calls.filter(([, options]) =>
        ['PUT', 'DELETE'].includes(options?.method ?? ''),
      ),
  };
}

function renderGuitar(path = '/guitars/7') {
  return renderRoute(<GuitarDetailsRoute />, path, '/guitars/:id', [
    { path: '/guitars/:id/sound-profiles', element: <GuitarVotesRoute /> },
    { path: '/guitars/:id/reviews', element: <GuitarReviewsRoute /> },
  ]);
}

async function editor() {
  if (
    screen.queryByRole('heading', { name: 'Recent votes' }) ||
    screen.queryByRole('heading', { name: 'Reviews' })
  ) {
    await userEvent.click(screen.getByRole('link', { name: 'Details' }));
  }
  if (!screen.queryByRole('form', { name: 'Your sound profile' })) {
    await userEvent.click(await screen.findByRole('button', { name: 'Vote' }));
  }
  return screen.findByRole('form', { name: 'Your sound profile' });
}

async function recentVotes() {
  if (!screen.queryByRole('heading', { name: 'Recent votes' })) {
    await userEvent.click(
      await screen.findByRole('link', { name: 'Recent votes' }),
    );
  }
  return screen.findByRole('region', { name: 'Individual sound profiles' });
}

describe('guitar sound profiles', () => {
  it('navigates between guitar details, votes and reviews through the entity navigation', async () => {
    const user = userEvent.setup();
    mockApi([profile({ tone: 5, review: 'A public review.' })]);
    const { router } = renderGuitar();
    const navigation = await screen.findByRole('navigation', {
      name: 'Guitar',
    });
    await user.click(
      within(navigation).getByRole('link', { name: 'SP Votes' }),
    );
    const votes = await screen.findByRole('table', { name: 'Recent votes' });
    expect(router.state.location.pathname).toBe('/guitars/7/sound-profiles');
    expect(
      within(votes).getByRole('cell', { name: '0, Warm to Bright' }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'SP Votes' },
      ),
    ).toHaveAttribute('aria-current', 'page');
    await user.click(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'Reviews' },
      ),
    );
    expect(await screen.findByText('A public review.')).toBeVisible();
    expect(router.state.location.pathname).toBe('/guitars/7/reviews');
    expect(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'Reviews' },
      ),
    ).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('link', { name: 'Details' }));
    expect(router.state.location.pathname).toBe('/guitars/7');
    const aggregate = await screen.findByRole('region', {
      name: 'Sound profiles',
    });
    expect(
      within(aggregate).getByRole('link', { name: 'Recent votes' }),
    ).toHaveAttribute('href', '/guitars/7/sound-profiles');
    expect(
      within(aggregate).getByRole('link', { name: 'Reviews' }),
    ).toHaveAttribute('href', '/guitars/7/reviews');
  });

  it('shows public aggregates from the first vote and switches to median without another request', async () => {
    const user = userEvent.setup();
    const api = mockApi([
      profile({ tone: 4, sustain: 0, userId: 2, username: 'Public-player' }),
      profile({ tone: 6, userId: 3 }),
      profile({ tone: 7, userId: 4 }),
      profile({ tone: 8, userId: 5 }),
    ]);
    api.state.summary = {
      ...emptySummary,
      tone: { count: 4, average: 6.25, median: 6.5 },
      sustain: { count: 1, average: 0, median: 0 },
    };
    const { router } = renderGuitar();
    const tone = await screen.findByRole('meter', { name: 'Tone' });
    expect(tone).toHaveAttribute('aria-valuenow', '1.25');
    expect(tone).toHaveAttribute(
      'aria-valuetext',
      'average 1.3, Warm to Bright, 4 ratings',
    );
    expect(screen.getByRole('meter', { name: 'Sustain' })).toHaveAttribute(
      'aria-valuenow',
      '-5',
    );
    expect(screen.getByRole('meter', { name: 'Sustain' })).toHaveAttribute(
      'aria-valuetext',
      'average -5.0, Short to Long, 1 rating',
    );
    expect(
      screen.queryByRole('meter', { name: 'Attack' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText('No ratings')).toHaveLength(6);
    expect(screen.getByText('1 rating')).toBeVisible();
    const requests = api.fetch.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Median' }));
    expect(tone).toHaveAttribute('aria-valuenow', '1.5');
    expect(tone).toHaveAttribute(
      'aria-valuetext',
      'median 1.5, Warm to Bright, 4 ratings',
    );
    expect(screen.getByRole('button', { name: 'Median' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(api.fetch).toHaveBeenCalledTimes(requests);
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(
      api.fetch.mock.calls.some(([input]) =>
        requestUrl(input).endsWith('/mine'),
      ),
    ).toBe(false);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      api.fetch.mock.calls.filter(
        ([input]) =>
          new URL(requestUrl(input)).pathname ===
          '/api/guitars/7/sound-profiles',
      ),
    ).toHaveLength(0);
    const list = await recentVotes();
    expect(router.state.location.pathname).toBe('/guitars/7/sound-profiles');
    expect(
      await within(list).findByRole('table', { name: 'Recent votes' }),
    ).toBeVisible();
    expect(
      within(list).getByRole('link', { name: 'Public-player' }),
    ).toHaveAttribute('href', '/users/Public-player');
    expect(
      within(list).getByRole('cell', { name: '-1, Warm to Bright' }),
    ).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Details' }));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(await screen.findByRole('meter', { name: 'Tone' })).toHaveAttribute(
      'aria-valuenow',
      '1.25',
    );
  });

  it('switches aggregate bars to personal ratings and toggles hints without submitting', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi([profile({ tone: 1 })]);
    api.state.summary = {
      ...emptySummary,
      tone: { count: 3, average: 8, median: 9 },
    };
    renderGuitar();
    expect(await screen.findByRole('meter', { name: 'Tone' })).toHaveAttribute(
      'aria-valuenow',
      '3',
    );
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    const summaryHint = screen.getByRole('button', { name: 'Tone' });
    await user.click(summaryHint);
    expect(summaryHint).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(soundProfileTraits[0].hint)).toBeVisible();
    await user.keyboard('{Enter}');
    expect(summaryHint).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(soundProfileTraits[0].hint)).not.toBeVisible();
    let form = await editor();
    expect(
      screen.queryByRole('meter', { name: 'Tone' }),
    ).not.toBeInTheDocument();
    const tone = within(form).getByRole('slider', { name: 'Tone' });
    expect(tone).toHaveValue('-4');
    expect(tone).toHaveFocus();
    expect(
      within(form).getByRole('slider', { name: 'Sustain' }),
    ).toHaveAttribute('aria-valuetext', 'Unanswered');
    const hint = within(form).getByRole('button', { name: 'Tone' });
    await user.click(hint);
    expect(within(form).getByText(soundProfileTraits[0].hint)).toBeVisible();
    tone.focus();
    await user.keyboard(' ');
    expect(tone).toHaveValue('-4');
    await user.click(within(form).getByRole('button', { name: 'Reset Tone' }));
    expect(tone).toHaveAttribute('aria-valuetext', 'Unanswered');
    tone.focus();
    await user.keyboard(' ');
    expect(tone).toHaveAttribute('aria-valuetext', '0, Warm to Bright');
    expect(api.writes()).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Vote' })).toHaveFocus();
    expect(await screen.findByRole('meter', { name: 'Tone' })).toHaveAttribute(
      'aria-valuenow',
      '3',
    );
    form = await editor();
    expect(within(form).getByRole('slider', { name: 'Tone' })).toHaveValue(
      '-4',
    );
    expect(api.writes()).toHaveLength(0);
  });

  it('keeps unanswered distinct from deliberate zero, clears a trait, and publishes one whole profile', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi();
    renderGuitar();
    const form = await editor();
    const tone = within(form).getByRole('slider', { name: 'Tone' });
    const save = within(form).getByRole('button', {
      name: 'Save sound profile',
    });
    for (const { label } of soundProfileTraits) {
      const slider = within(form).getByRole('slider', { name: label });
      expect(slider).toHaveAttribute('min', '-5');
      expect(slider).toHaveAttribute('max', '5');
      expect(slider).toHaveAttribute('aria-valuetext', 'Unanswered');
    }
    expect(tone).toHaveAttribute('aria-valuetext', 'Unanswered');
    expect(save).toBeDisabled();
    fireEvent.submit(form);
    await user.click(tone);
    expect(tone).toHaveAttribute('aria-valuetext', '0, Warm to Bright');
    expect(save).toBeEnabled();
    await user.click(within(form).getByRole('button', { name: 'Reset Tone' }));
    expect(tone).toHaveAttribute('aria-valuetext', 'Unanswered');
    expect(save).toBeDisabled();
    await user.click(within(form).getByRole('slider', { name: 'Sustain' }));
    fireEvent.change(within(form).getByRole('slider', { name: 'Fullness' }), {
      target: { value: '5' },
    });
    fireEvent.change(
      within(form).getByRole('slider', { name: 'Acoustic volume' }),
      { target: { value: '-5' } },
    );
    await user.click(tone);
    expect(api.writes()).toHaveLength(0);
    await user.click(save);
    await waitFor(() => expect(api.writes()).toHaveLength(1));
    const [url, options] = api.writes()[0]!;
    expect(requestUrl(url)).toMatch(/\/api\/guitars\/7\/sound-profiles\/mine$/);
    expect(options?.method).toBe('PUT');
    expect(requestBody(options)).toEqual({
      ...emptySoundProfile,
      tone: 5,
      sustain: 5,
      fullness: 10,
      acousticVolume: 0,
    });
    await screen.findByRole('button', { name: 'Vote' });
    const savedForm = await editor();
    expect(
      within(savedForm).getByRole('button', {
        name: 'Delete my sound profile',
      }),
    ).toBeEnabled();
    const individual = await recentVotes();
    expect(
      await within(individual).findByRole('link', { name: 'Author' }),
    ).toHaveAttribute('href', '/users/Author');
    expect(
      within(individual).getByRole('cell', { name: '0, Warm to Bright' }),
    ).toBeVisible();
    expect(
      within(individual).getByRole('cell', { name: '0, Short to Long' }),
    ).toBeVisible();
    expect(
      within(individual).getByRole('cell', { name: '5, Thin to Full' }),
    ).toBeVisible();
    expect(
      within(individual).getByRole('cell', { name: '-5, Quiet to Loud' }),
    ).toBeVisible();
    expect(
      within(individual).getAllByRole('cell', { name: 'Unanswered' }),
    ).toHaveLength(4);
  });

  it('replaces all saved traits, invalidates the public summary, and retains edits on failed save and background refetch', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi([profile({ tone: 1, sustain: 2 })]);
    api.state.saveFailures = 1;
    renderGuitar();
    const form = await editor();
    const tone = within(form).getByRole('slider', { name: 'Tone' });
    fireEvent.change(tone, { target: { value: '0' } });
    await user.click(
      within(form).getByRole('button', { name: 'Reset Sustain' }),
    );
    await user.click(within(form).getByRole('slider', { name: 'Fullness' }));
    await user.type(
      within(form).getByRole('textbox', { name: 'Review (optional)' }),
      'An unsaved review.',
    );
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(/server/);
    expect(tone).toHaveValue('0');
    expect(
      within(form).getByRole('textbox', { name: 'Review (optional)' }),
    ).toHaveValue('An unsaved review.');
    expect(
      within(form).getByRole('slider', { name: 'Sustain' }),
    ).toHaveAttribute('aria-valuetext', 'Unanswered');
    api.state.profiles = [profile({ tone: 10, sustain: 2 })];
    await act(() =>
      queryClient.invalidateQueries({
        queryKey: soundProfileKeys.mine(7, 1),
      }),
    );
    expect(tone).toHaveValue('0');
    expect(within(form).getByRole('slider', { name: 'Fullness' })).toHaveValue(
      '0',
    );
    api.state.summary = {
      ...emptySummary,
      tone: { count: 1, average: 5, median: 5 },
    };
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    await waitFor(() => expect(api.writes()).toHaveLength(2));
    expect(requestBody(api.writes()[1]?.[1])).toEqual({
      ...emptySoundProfile,
      tone: 5,
      fullness: 5,
      review: 'An unsaved review.',
    });
    expect(await screen.findByRole('meter', { name: 'Tone' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('publishes review-only profiles without midpoint votes and enforces the review limit on replacement', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi();
    renderGuitar();
    let form = await editor();
    let review = within(form).getByRole('textbox', {
      name: 'Review (optional)',
    });
    fireEvent.change(review, { target: { value: ' \t\n' } });
    expect(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    ).toBeDisabled();
    await user.clear(review);
    await user.type(review, 'A clear sound and a comfortable neck.');
    expect(api.writes()).toHaveLength(0);
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    await screen.findByRole('button', { name: 'Vote' });
    expect(api.state.profiles).toEqual([
      profile({ review: 'A clear sound and a comfortable neck.' }),
    ]);
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    await user.click(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'Reviews' },
      ),
    );
    const list = await screen.findByRole('region', { name: 'Reviews' });
    const publishedReview = await within(list).findByText(
      'A clear sound and a comfortable neck.',
    );
    expect(publishedReview).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    form = await editor();
    review = within(form).getByRole('textbox', { name: 'Review (optional)' });
    expect(review).toHaveValue('A clear sound and a comfortable neck.');
    fireEvent.change(review, { target: { value: 'x'.repeat(10001) } });
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '10,000 characters',
    );
    expect(api.writes()).toHaveLength(1);
    const maximum = 'a' + ' '.repeat(9998) + 'b';
    fireEvent.change(review, { target: { value: maximum } });
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    await screen.findByRole('button', { name: 'Vote' });
    expect(api.state.profiles[0]?.review).toBe(maximum);
    expect(api.state.profiles).toHaveLength(1);
    expect(api.writes()).toHaveLength(2);
    form = await editor();
    await user.click(within(form).getByRole('slider', { name: 'Tone' }));
    await user.clear(
      within(form).getByRole('textbox', { name: 'Review (optional)' }),
    );
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    await screen.findByRole('button', { name: 'Vote' });
    expect(requestBody(api.writes()[2]?.[1])).toEqual({
      ...emptySoundProfile,
      tone: 5,
    });
    expect(api.state.profiles).toEqual([profile({ tone: 5 })]);
  });

  it('reports an offline save without queuing it and keeps the draft for an explicit retry', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi();
    renderGuitar();
    const form = await editor();
    await user.click(within(form).getByRole('slider', { name: 'Tone' }));
    try {
      api.state.networkOffline = true;
      act(() => onlineManager.setOnline(false));
      await user.click(
        within(form).getByRole('button', { name: 'Save sound profile' }),
      );
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Unable to reach GuitarDB',
      );
      expect(api.writes()).toHaveLength(1);
      expect(within(form).getByRole('slider', { name: 'Tone' })).toHaveValue(
        '0',
      );
      expect(
        within(form).getByRole('button', { name: 'Save sound profile' }),
      ).toBeEnabled();
      api.state.networkOffline = false;
      await act(async () => {
        onlineManager.setOnline(true);
        await queryClient.resumePausedMutations();
      });
      expect(api.writes()).toHaveLength(1);
      expect(api.state.profiles).toHaveLength(0);
      await user.click(
        within(form).getByRole('button', { name: 'Save sound profile' }),
      );
      await waitFor(() => expect(api.state.profiles).toHaveLength(1));
      expect(api.writes()).toHaveLength(2);
      expect(api.state.profiles[0]?.tone).toBe(5);
    } finally {
      act(() => onlineManager.setOnline(true));
    }
  });

  it('sends one save while pending and deletes the entire published profile after confirmation', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi([profile({ attack: 3 })]);
    const pending = deferred<Response>();
    api.state.pendingSave = pending.promise;
    renderGuitar();
    let form = await editor();
    const save = within(form).getByRole('button', {
      name: 'Save sound profile',
    });
    await user.click(save);
    expect(
      within(form).getByRole('button', { name: 'Saving...' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('form', { name: 'Your sound profile' })).toBe(form);
    expect(within(form).getByRole('slider', { name: 'Attack' })).toBeDisabled();
    fireEvent.submit(form);
    expect(api.writes()).toHaveLength(1);
    pending.resolve(json(true));
    await screen.findByRole('button', { name: 'Vote' });
    form = await editor();
    const deleteButton = within(form).getByRole('button', {
      name: 'Delete my sound profile',
    });
    await waitFor(() => expect(deleteButton).toBeEnabled());
    await user.click(
      within(form).getByRole('button', { name: 'Reset Attack' }),
    );
    expect(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    ).toBeDisabled();
    await user.click(deleteButton);
    expect(api.writes()).toHaveLength(1);
    await user.click(
      within(form).getByRole('button', { name: 'Confirm delete' }),
    );
    await waitFor(() => expect(api.state.profiles).toHaveLength(0));
    await screen.findByRole('button', { name: 'Vote' });
    form = await editor();
    await waitFor(() =>
      expect(
        within(form).getByRole('slider', { name: 'Attack' }),
      ).toHaveAttribute('aria-valuetext', 'Unanswered'),
    );
    expect(requestUrl(api.writes()[1]?.[0])).toMatch(/\/sound-profiles\/mine$/);
    expect(api.writes()[1]?.[1]?.method).toBe('DELETE');
    expect(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    ).toBeDisabled();
    expect(
      await within(await recentVotes()).findByText('No votes on this page.'),
    ).toBeVisible();
  });

  it('keeps drafts account-scoped across sign-out, account switches, and the auth query-cache reset', async () => {
    const author = sessionUser();
    const other = sessionUser([], { id: 2, username: 'Other-player' });
    setCurrentUser(author);
    const user = userEvent.setup();
    const api = mockApi([], [author, other]);
    renderGuitar();
    let form = await editor();
    fireEvent.change(within(form).getByRole('slider', { name: 'Tone' }), {
      target: { value: '3' },
    });
    act(() => setCurrentUser(other));
    form = await editor();
    expect(within(form).getByRole('slider', { name: 'Tone' })).toHaveAttribute(
      'aria-valuetext',
      'Unanswered',
    );
    fireEvent.change(within(form).getByRole('slider', { name: 'Attack' }), {
      target: { value: '-2' },
    });
    act(() => signOut());
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    act(() => setCurrentUser(author));
    form = await editor();
    expect(within(form).getByRole('slider', { name: 'Tone' })).toHaveValue('3');
    expect(
      within(form).getByRole('slider', { name: 'Attack' }),
    ).toHaveAttribute('aria-valuetext', 'Unanswered');
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    await waitFor(() => expect(api.writes()).toHaveLength(1));
    const options = api.writes()[0]?.[1];
    expect(new Headers(options?.headers).get('Authorization')).toBe(
      `Bearer ${author.token}`,
    );
    expect(requestBody(options)).toEqual({ ...emptySoundProfile, tone: 8 });
    act(() => setCurrentUser(other));
    form = await editor();
    expect(within(form).getByRole('slider', { name: 'Attack' })).toHaveValue(
      '-2',
    );
    expect(within(form).getByRole('slider', { name: 'Tone' })).toHaveAttribute(
      'aria-valuetext',
      'Unanswered',
    );
  });

  it.each(['Moderator', 'Admin'])(
    'paginates attributed public profiles and lets %s delete another profile, recovering when the last page becomes empty',
    async (role) => {
      setCurrentUser(sessionUser([role]));
      const user = userEvent.setup();
      const api = mockApi(
        Array.from({ length: 11 }, (_, index) =>
          profile({
            userId: 20 - index,
            username: `Player-${20 - index}`,
            tone: index === 0 ? 5 : 0,
            review: index === 0 ? 'A published review.' : null,
          }),
        ),
      );
      const { router } = renderGuitar();
      const list = await recentVotes();
      expect(
        await within(list).findByRole('link', { name: 'Player-20' }),
      ).toHaveAttribute('href', '/users/Player-20');
      expect(
        within(list).getByRole('cell', { name: '0, Warm to Bright' }),
      ).toBeVisible();
      expect(
        within(list).getAllByRole('cell', { name: 'Unanswered' }),
      ).toHaveLength(70);
      expect(screen.queryByText('A published review.')).not.toBeInTheDocument();
      await user.click(within(list).getByRole('button', { name: 'Next' }));
      expect(
        await within(list).findByRole('link', { name: 'Player-10' }),
      ).toHaveAttribute('href', '/users/Player-10');
      expect(router.state.location.search).toBe('?p=2');
      expect(
        within(list).queryByRole('link', { name: 'Player-20' }),
      ).not.toBeInTheDocument();
      expect(
        within(list).getByRole('cell', { name: '-5, Warm to Bright' }),
      ).toBeVisible();
      await user.click(
        within(list).getByRole('button', {
          name: 'Delete sound profile by Player-10',
        }),
      );
      expect(api.writes()).toHaveLength(0);
      await user.click(
        within(list).getByRole('button', { name: 'Confirm delete' }),
      );
      await waitFor(() => expect(api.writes()).toHaveLength(1));
      expect(requestUrl(api.writes()[0]?.[0])).toMatch(/\/sound-profiles\/10$/);
      expect(api.writes()[0]?.[1]?.method).toBe('DELETE');
      expect(
        await within(list).findByRole('link', { name: 'Player-20' }),
      ).toBeVisible();
      expect(
        within(list).getByRole('button', { name: 'Page 1' }),
      ).toHaveAttribute('aria-current', 'page');
      expect(router.state.location.search).toBe('?p=1');
    },
  );

  it('does not expose moderation controls to regular signed-in accounts', async () => {
    setCurrentUser(sessionUser());
    const api = mockApi([
      profile({ userId: 2, username: 'Other-player', tone: 0 }),
    ]);
    renderGuitar();
    await screen.findByRole('link', { name: 'Recent votes' });
    const list = await recentVotes();
    const link = await within(list).findByRole('link', {
      name: 'Other-player',
    });
    expect(link).toHaveAttribute('href', '/users/Other-player');
    expect(
      screen.queryByRole('button', { name: /Delete sound profile by/ }),
    ).not.toBeInTheDocument();
    expect(api.writes()).toHaveLength(0);
  });

  it('loads vote-page URLs directly, keeps server paging, and excludes review-only profiles', async () => {
    const user = userEvent.setup();
    mockApi([
      profile({ userId: 30, username: 'Reviewer', review: 'Only a review.' }),
      ...Array.from({ length: 10 }, (_, index) =>
        profile({ userId: 20 - index, username: `Player-${index}`, tone: 5 }),
      ),
    ]);
    const { router } = renderGuitar('/guitars/7/sound-profiles?p=2');
    const table = await screen.findByRole('table', { name: 'Recent votes' });
    expect(
      await within(table).findByRole('link', { name: 'Player-9' }),
    ).toBeVisible();
    expect(
      within(table).getByRole('cell', { name: '0, Warm to Bright' }),
    ).toBeVisible();
    expect(router.state.location.search).toBe('?p=2');
    await user.click(screen.getByRole('button', { name: 'Prev' }));
    const firstPage = await screen.findByRole('table', {
      name: 'Recent votes',
    });
    expect(
      await within(firstPage).findByRole('link', { name: 'Player-0' }),
    ).toBeVisible();
    expect(
      within(firstPage).queryByRole('link', { name: 'Reviewer' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Only a review.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Details' }));
    expect(
      await screen.findByRole('link', { name: 'Recent votes' }),
    ).toHaveAttribute('href', '/guitars/7/sound-profiles');
    expect(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'Reviews' },
      ),
    ).toHaveAttribute('href', '/guitars/7/reviews');
  });

  it('keeps review-page server pagination through sparse pages and authorized deletion', async () => {
    setCurrentUser(sessionUser(['Moderator']));
    const user = userEvent.setup();
    const text = `Full review.\nhttps://example.invalid/${'a'.repeat(640)}`;
    const api = mockApi([
      ...Array.from({ length: 10 }, (_, index) =>
        profile({ userId: 20 - index, username: `Player-${index}`, tone: 5 }),
      ),
      profile({ userId: 2, username: 'Reviewer', review: text }),
    ]);
    const { router } = renderGuitar('/guitars/7/reviews');
    const reviews = await screen.findByRole('region', { name: 'Reviews' });
    expect(
      await within(reviews).findByText('No reviews on this page.'),
    ).toBeVisible();
    await user.click(within(reviews).getByRole('button', { name: 'Next' }));
    expect(
      await within(reviews).findByText(text, {
        exact: false,
        normalizer: (value) => value,
      }),
    ).toBeVisible();
    expect(
      within(reviews).getByRole('link', { name: 'Reviewer' }),
    ).toHaveAttribute('href', '/users/Reviewer');
    expect(router.state.location.search).toBe('?p=2');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.click(
      within(reviews).getByRole('button', {
        name: 'Delete sound profile by Reviewer',
      }),
    );
    expect(api.writes()).toHaveLength(0);
    await user.click(
      within(reviews).getByRole('button', { name: 'Confirm delete' }),
    );
    await waitFor(() => expect(api.state.profiles).toHaveLength(10));
    expect(
      await within(reviews).findByText('No reviews on this page.'),
    ).toBeVisible();
    await waitFor(() => expect(router.state.location.search).toBe('?p=1'));
  });

  it.each([
    '/guitars/7',
    '/guitars/7/sound-profiles',
    '/guitars/7/reviews',
    '/guitars/invalid/reviews',
  ])(
    'does not render sound-profile content for a missing guitar at %s',
    async (path) => {
      setCurrentUser(sessionUser());
      const fetch = vi
        .mocked(globalThis.fetch)
        .mockResolvedValue(json('Not found', 404));
      renderGuitar(path);
      expect(
        await screen.findByRole('heading', { name: 'Guitar Not Found' }),
      ).toBeVisible();
      expect(screen.queryByRole('form')).not.toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(fetch).toHaveBeenCalledTimes(path.includes('invalid') ? 0 : 1);
    },
  );
});
