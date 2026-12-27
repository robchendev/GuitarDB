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
import type {
  SoundProfileSummary,
  SoundProfileVote,
} from '@/features/guitars/types/sound-profile';
import { guitarSchema, type Guitar } from '@/features/guitars/types/guitar';
import {
  GuitarType,
  isAcousticGuitar,
} from '@/features/guitars/types/specifications';
import { soundProfileTraits } from '@/lib/sound-profile/traits';
import { queryClient } from '@/lib/react-query';
import { emptySoundProfile } from '@/lib/sound-profile/values';
import { setCurrentUser } from '@/stores/session';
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

import GuitarDetailsRoute from './guitar';
import GuitarReviewsRoute from './reviews';
import GuitarReviewRoute from './review';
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
    review: null,
    userId: 1,
    username: 'Author',
    updatedAt: '2026-12-01T10:00:00Z',
    ...values,
  };
}

function mockApi(profiles: SoundProfileVote[] = []) {
  const state: {
    profiles: SoundProfileVote[];
    mine: SoundProfileVote | null;
    summary: SoundProfileSummary;
    failure: 'server' | 'offline' | null;
    pendingSave?: Promise<Response>;
    guitar: Guitar;
  } = { profiles, mine: null, summary: emptySummary, failure: null, guitar };
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation(async (input, options) => {
      const url = new URL(requestUrl(input));
      const method = options?.method ?? 'GET';
      const base = '/api/guitars/7/sound-profiles';
      if (url.pathname === '/api/guitars/7') return json(state.guitar);
      if (url.pathname === `${base}/summary`) return json(state.summary);
      if (url.pathname === base && method === 'GET') {
        const currentPage = Number(url.searchParams.get('page'));
        return page(
          state.profiles.slice((currentPage - 1) * 10, currentPage * 10),
          currentPage,
          10,
          state.profiles.length,
        );
      }
      if (url.pathname === `${base}/mine` && method === 'GET')
        return json({
          profile: isAcousticGuitar(state.guitar.guitarType)
            ? state.mine
            : null,
          hasStoredVote: soundProfileTraits.some(
            ({ key }) => state.mine?.[key] != null,
          ),
        });
      if (url.pathname === `${base}/mine/vote` && method === 'PATCH') {
        if (state.failure === 'offline')
          throw new TypeError('Network unavailable.');
        if (state.failure === 'server') return json('Save failed', 500);
        return state.pendingSave ?? json(true);
      }
      if (url.pathname === `${base}/mine/vote` && method === 'DELETE') {
        state.mine = state.mine?.review
          ? { ...state.mine, ...emptySoundProfile }
          : null;
        return new Response(null, { status: 204 });
      }
      if (url.pathname.startsWith(`${base}/`) && method === 'DELETE')
        return new Response(null, { status: 204 });
      const reviews = '/api/guitars/7/reviews';
      if (url.pathname === `${reviews}/mine`)
        return json({
          review: state.mine?.review ?? null,
          isHidden: state.mine?.isHidden ?? false,
        });
      if (url.pathname === reviews)
        return page(
          state.profiles
            .filter((p) => p.review)
            .map((p) => ({
              userId: p.userId,
              username: p.username,
              updatedAt: p.updatedAt,
              excerpt: p.review!.slice(0, 300),
              hasMore: p.review!.length > 300,
            })),
          1,
          10,
          state.profiles.filter((p) => p.review).length,
        );
      const reviewAuthor = Number(url.pathname.slice(reviews.length + 1));
      const reviewed = state.profiles.find((p) => p.userId === reviewAuthor);
      if (url.pathname.startsWith(reviews + '/') && reviewed)
        return json({
          id: reviewed.userId,
          userId: reviewed.userId,
          username: reviewed.username,
          updatedAt: reviewed.updatedAt,
          review: reviewed.review,
          soundProfile: reviewed,
        });
      if (/^\/api\/reviews\/\d+\/comments$/.test(url.pathname))
        return json({
          posts: [],
          page: 1,
          totalPages: 0,
          totalCount: 0,
          canReply: false,
          canModerate: false,
          isFollowing: false,
        });
      throw new Error(`Unexpected request: ${method} ${url.pathname}`);
    });
  return {
    state,
    fetch,
    writes: () =>
      fetch.mock.calls.filter(([, options]) =>
        ['PATCH', 'PUT', 'DELETE'].includes(options?.method ?? ''),
      ),
  };
}

function renderGuitar(path = '/guitars/7') {
  return renderRoute(<GuitarDetailsRoute />, path, '/guitars/:id', [
    { path: '/guitars/:id/sound-profiles', element: <GuitarVotesRoute /> },
    { path: '/guitars/:id/reviews', element: <GuitarReviewsRoute /> },
    { path: '/guitars/:id/reviews/:userId', element: <GuitarReviewRoute /> },
    { path: '/signin', element: <p>Sign in</p> },
  ]);
}

async function editor() {
  await userEvent.click(await screen.findByRole('button', { name: 'Vote' }));
  return screen.findByRole('form', { name: 'Your sound profile' });
}

describe('guitar sound profiles', () => {
  it.each([
    GuitarType.SolidBodyElectric,
    GuitarType.HollowOrSemiHollowElectric,
  ])(
    'keeps removal available without sound voting or aggregate requests for electric type %s',
    async (guitarType) => {
      setCurrentUser(sessionUser());
      queryClient.setQueryData(['contribution-permissions', 1], {
        canEdit: true,
        canVote: false,
        canReview: true,
        editingPaused: false,
        reviewsPaused: false,
        isModerator: false,
      });
      const api = mockApi();
      api.state.guitar = guitarSchema.parse({
        ...guitar,
        guitarType,
        bodyConstruction:
          guitarType === GuitarType.HollowOrSemiHollowElectric ? 2 : null,
      });
      api.state.mine = profile({ tone: 4, review: 'Stored review' });
      const user = userEvent.setup();
      renderGuitar();
      await user.click(
        await screen.findByRole('button', { name: 'Remove my vote' }),
      );
      expect(
        screen.queryByRole('button', { name: 'Vote' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'SP Votes' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('meter')).not.toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Write a review' }),
      ).toBeVisible();
      expect(
        api.fetch.mock.calls.some(([input]) =>
          /sound-profiles(\/summary)?$/.test(
            new URL(requestUrl(input)).pathname,
          ),
        ),
      ).toBe(false);
      await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'Remove my vote' }),
        ).not.toBeInTheDocument(),
      );
      expect(api.writes()).toHaveLength(1);
      expect(api.writes()[0]?.[1]?.method).toBe('DELETE');
    },
  );

  it('shows an electric review without rating data from a stored vote', async () => {
    const api = mockApi([
      profile({ userId: 2, tone: 9, review: 'Electric guitar review' }),
    ]);
    api.state.guitar = guitarSchema.parse({
      ...guitar,
      guitarType: GuitarType.SolidBodyElectric,
    });
    renderGuitar('/guitars/7/reviews/2');
    expect(await screen.findByText('Electric guitar review')).toBeVisible();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(
      api.fetch.mock.calls.some(([input]) =>
        requestUrl(input).includes('/sound-profiles'),
      ),
    ).toBe(false);
  });

  it.each([true, false])(
    'opens the review editor directly from details with signed-in=%s and retains the sign-in destination',
    async (signedIn) => {
      if (signedIn) setCurrentUser(sessionUser());
      const api = mockApi();
      api.state.mine = profile({ tone: 10, review: 'Existing review' });
      const user = userEvent.setup();
      const { router } = renderGuitar();
      await user.click(
        await screen.findByRole('link', { name: 'Write a review' }),
      );
      if (!signedIn) {
        await waitFor(() =>
          expect(router.state.location.pathname).toBe('/signin'),
        );
        const destination = new URLSearchParams(
          router.state.location.search,
        ).get('redirectUrl');
        expect(destination).toBe('/guitars/7/reviews?write=1');
        if (destination === null)
          throw new Error('Review editor sign-in destination is missing.');
        act(() => {
          setCurrentUser(sessionUser());
          queryClient.setQueryData(['contribution-permissions', 1], {
            canEdit: true,
            canVote: false,
            canReview: true,
            editingPaused: false,
            reviewsPaused: false,
            isModerator: false,
          });
        });
        await act(() => router.navigate(destination));
      }
      const form = await screen.findByRole('form', { name: 'Your review' });
      expect(within(form).getByRole('textbox', { name: 'Review' })).toHaveValue(
        'Existing review',
      );
      expect(router.state.location.pathname).toBe('/guitars/7/reviews');
      expect(api.writes()).toHaveLength(0);
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await waitFor(() =>
        expect(screen.queryByRole('form')).not.toBeInTheDocument(),
      );
      expect(router.state.location.search).toBe('');
    },
  );

  it('keeps owner self-deletion available when voting and review changes are revoked', async () => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(['contribution-permissions', 1], {
      canEdit: true,
      canVote: false,
      canReview: false,
      editingPaused: false,
      reviewsPaused: false,
      isModerator: false,
    });
    const api = mockApi();
    api.state.mine = profile({ tone: 3, review: 'Retained review' });
    const user = userEvent.setup();
    renderGuitar();
    const form = await editor();
    expect(within(form).getByRole('slider', { name: 'Tone' })).toBeDisabled();
    await user.click(
      within(form).getByRole('button', { name: 'Remove my vote' }),
    );
    await user.click(
      within(form).getByRole('button', { name: 'Confirm delete' }),
    );
    await screen.findByRole('button', { name: 'Vote' });
    expect(api.writes()).toHaveLength(1);
    expect(api.writes()[0]?.[1]?.method).toBe('DELETE');
    expect(api.state.mine?.review).toBe('Retained review');
    expect(api.state.mine?.tone).toBeNull();
  });

  it('displays per-trait aggregates from the first rating and switches to median without fetching', async () => {
    const user = userEvent.setup();
    const api = mockApi();
    api.state.summary = {
      ...emptySummary,
      tone: { count: 4, average: 6.25, median: 6.5 },
      sustain: { count: 1, average: 0, median: 0 },
    };
    renderGuitar();
    const tone = await screen.findByRole('meter', { name: 'Tone' });
    expect(tone).toHaveAttribute(
      'aria-valuetext',
      'average 1.3, Warm to Bright, 4 ratings',
    );
    expect(screen.getByRole('meter', { name: 'Sustain' })).toHaveAttribute(
      'aria-valuetext',
      'average -5.0, Short to Long, 1 rating',
    );
    const requests = api.fetch.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Median' }));
    expect(tone).toHaveAttribute('aria-valuenow', '1.5');
    expect(api.fetch).toHaveBeenCalledTimes(requests);
  });

  it('navigates the reading pages and displays attributed zero, unanswered ratings and full reviews', async () => {
    const user = userEvent.setup();
    const review = `Full review.\nhttps://example.invalid/${'a'.repeat(640)}`;
    mockApi([
      profile({ userId: 2, username: 'Player', tone: 5, sustain: 0, review }),
      profile({ userId: 3, username: 'Reviewer', review: 'Only a review.' }),
    ]);
    const { router } = renderGuitar();
    await user.click(await screen.findByRole('link', { name: 'Recent votes' }));
    const table = await screen.findByRole('table', { name: 'Recent votes' });
    expect(router.state.location.pathname).toBe('/guitars/7/sound-profiles');
    expect(within(table).getByRole('link', { name: 'Player' })).toBeVisible();
    expect(
      within(table).getByRole('cell', { name: '0, Warm to Bright' }),
    ).toHaveTextContent('0');
    expect(
      within(table).getByRole('cell', { name: '-5, Short to Long' }),
    ).toHaveTextContent('-5');
    expect(
      within(table).getAllByRole('cell', { name: 'Unanswered' })[0],
    ).toHaveTextContent('-');
    expect(
      within(table).queryByRole('link', { name: 'Reviewer' }),
    ).not.toBeInTheDocument();
    await user.click(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'Reviews' },
      ),
    );
    expect(
      await screen.findByText(review.slice(0, 300) + '...', {
        normalizer: (value) => value,
      }),
    ).toBeVisible();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('link', { name: 'Read review by Player' }),
    );
    expect(
      await screen.findByText(review, { normalizer: (value) => value }),
    ).toBeVisible();
    expect(screen.getByRole('meter', { name: 'Tone' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(screen.getByRole('meter', { name: 'Sustain' })).toHaveAttribute(
      'aria-valuenow',
      '-5',
    );
    expect(router.state.location.pathname).toBe('/guitars/7/reviews/2');
    await user.click(
      within(screen.getByRole('navigation', { name: 'Guitar' })).getByRole(
        'link',
        { name: 'SP Votes' },
      ),
    );
    await screen.findByRole('table', { name: 'Recent votes' });
    expect(router.state.location.pathname).toBe('/guitars/7/sound-profiles');
    await user.click(screen.getByRole('link', { name: 'Details' }));
    await screen.findByRole('region', { name: 'Sound profiles' });
    expect(router.state.location.pathname).toBe('/guitars/7');
  });

  it('loads personal ratings and saves signed values, deliberate zero and cleared traits in one vote request', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi();
    api.state.mine = profile({ tone: 1, sustain: 2 });
    api.state.summary = {
      ...emptySummary,
      tone: { count: 3, average: 8, median: 9 },
    };
    renderGuitar();
    const form = await editor();
    const tone = within(form).getByRole('slider', { name: 'Tone' });
    expect(tone).toHaveValue('-4');
    await user.click(within(form).getByRole('button', { name: 'Reset Tone' }));
    expect(tone).toHaveAttribute('aria-valuetext', 'Unanswered');
    tone.focus();
    await user.keyboard(' ');
    await user.click(
      within(form).getByRole('button', { name: 'Reset Sustain' }),
    );
    fireEvent.change(within(form).getByRole('slider', { name: 'Fullness' }), {
      target: { value: '5' },
    });
    fireEvent.change(
      within(form).getByRole('slider', { name: 'Acoustic volume' }),
      { target: { value: '-5' } },
    );
    expect(api.writes()).toHaveLength(0);
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    await screen.findByRole('button', { name: 'Vote' });
    expect(api.writes()).toHaveLength(1);
    const [input, options] = api.writes()[0]!;
    expect(requestUrl(input)).toMatch(/\/sound-profiles\/mine\/vote$/);
    expect(options?.method).toBe('PATCH');
    expect(requestBody(options)).toEqual({
      tone: 5,
      sustain: null,
      fullness: 10,
      acousticVolume: 0,
    });
  });

  it.each(['server', 'offline'] as const)(
    'retains edits after a %s failure and requires explicit retry',
    async (failure) => {
      setCurrentUser(sessionUser());
      const user = userEvent.setup();
      const api = mockApi();
      api.state.mine = profile({ tone: 1, sustain: 2 });
      api.state.failure = failure;
      renderGuitar();
      const form = await editor();
      const tone = within(form).getByRole('slider', { name: 'Tone' });
      fireEvent.change(tone, { target: { value: '0' } });
      await user.click(
        within(form).getByRole('button', { name: 'Reset Sustain' }),
      );
      try {
        if (failure === 'offline') act(() => onlineManager.setOnline(false));
        await user.click(
          within(form).getByRole('button', { name: 'Save sound profile' }),
        );
        expect(await screen.findByRole('alert')).toHaveTextContent(
          failure === 'offline' ? 'Unable to reach GuitarDB' : /server/,
        );
        api.state.mine = profile({ tone: 10 });
        await act(() =>
          queryClient.invalidateQueries({
            queryKey: soundProfileKeys.mine(7, 1),
          }),
        );
        expect(tone).toHaveValue('0');
        api.state.failure = null;
        if (failure === 'offline') {
          await act(async () => {
            onlineManager.setOnline(true);
            await queryClient.resumePausedMutations();
          });
        }
        expect(api.writes()).toHaveLength(1);
        api.state.summary = {
          ...emptySummary,
          tone: { count: 1, average: 5, median: 5 },
        };
        await user.click(
          within(form).getByRole('button', { name: 'Save sound profile' }),
        );
        expect(
          await screen.findByRole('meter', { name: 'Tone' }),
        ).toHaveAttribute('aria-valuenow', '0');
        expect(api.writes()).toHaveLength(2);
        expect(requestBody(api.writes()[1]?.[1])).toEqual({
          tone: 5,
          sustain: null,
        });
      } finally {
        act(() => onlineManager.setOnline(true));
      }
    },
  );

  it('blocks duplicate pending saves and deletes an owner profile only after confirmation', async () => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    const api = mockApi();
    api.state.mine = profile({ attack: 3 });
    const pending = deferred<Response>();
    api.state.pendingSave = pending.promise;
    renderGuitar();
    let form = await editor();
    fireEvent.change(within(form).getByRole('slider', { name: 'Attack' }), {
      target: { value: '4' },
    });
    await user.click(
      within(form).getByRole('button', { name: 'Save sound profile' }),
    );
    fireEvent.submit(form);
    await user.click(within(form).getByRole('button', { name: 'Saving...' }));
    pending.resolve(json(true));
    await screen.findByRole('button', { name: 'Vote' });
    form = await editor();
    await user.click(
      within(form).getByRole('button', { name: 'Remove my vote' }),
    );
    expect(api.writes()).toHaveLength(1);
    api.state.mine = null;
    await user.click(
      within(form).getByRole('button', { name: 'Confirm delete' }),
    );
    await screen.findByRole('button', { name: 'Vote' });
    expect(api.writes()).toHaveLength(2);
    expect(requestUrl(api.writes()[1]?.[0])).toMatch(
      /\/sound-profiles\/mine\/vote$/,
    );
    expect(api.writes()[1]?.[1]?.method).toBe('DELETE');
    const cleared = await editor();
    expect(
      within(cleared).getByRole('slider', { name: 'Attack' }),
    ).toHaveAttribute('aria-valuetext', 'Unanswered');
  });

  it('navigates sparse vote pages and recovers after deleting the last page', async () => {
    const path = 'sound-profiles';
    const empty = 'No votes on this page.';
    const excluded = { review: 'Only a review.' };
    setCurrentUser(sessionUser(['Moderator']));
    const user = userEvent.setup();
    const api = mockApi([
      ...Array.from({ length: 10 }, (_, index) =>
        profile({
          userId: index + 10,
          username: `Player-${index}`,
          ...excluded,
        }),
      ),
      profile({
        userId: 2,
        username: 'Last-player',
        tone: 5,
        review: 'A review.',
      }),
    ]);
    const { router } = renderGuitar(`/guitars/7/${path}?p=2`);
    await screen.findByRole('link', { name: 'Last-player' });
    await user.click(screen.getByRole('button', { name: 'Prev' }));
    expect(await screen.findByText(empty)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('link', { name: 'Last-player' });
    expect(router.state.location.search).toBe('?p=2');
    await user.click(
      screen.getByRole('button', {
        name: 'Delete sound profile by Last-player',
      }),
    );
    expect(api.writes()).toHaveLength(0);
    api.state.profiles = api.state.profiles.slice(0, 10);
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(() => expect(router.state.location.search).toBe('?p=1'));
    expect(await screen.findByText(empty)).toBeVisible();
    expect(api.writes()).toHaveLength(1);
    expect(requestUrl(api.writes()[0]?.[0])).toMatch(/\/sound-profiles\/2$/);
    expect(api.writes()[0]?.[1]?.method).toBe('DELETE');
  });

  it.each([
    { roles: [], permitted: false },
    { roles: ['Moderator'], permitted: true },
    { roles: ['Admin'], permitted: true },
  ])(
    'applies moderator controls for roles $roles',
    async ({ roles, permitted }) => {
      setCurrentUser(sessionUser(roles));
      mockApi([profile({ userId: 2, tone: 5 })]);
      renderGuitar('/guitars/7/sound-profiles');
      await screen.findByRole('link', { name: 'Author' });
      const remove = screen.queryByRole('button', {
        name: 'Delete sound profile by Author',
      });
      if (permitted) expect(remove).toBeVisible();
      else expect(remove).not.toBeInTheDocument();
    },
  );

  it('shows a missing-guitar result when opening its votes route', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(json('Not found', 404));
    renderGuitar('/guitars/7/sound-profiles');
    expect(
      await screen.findByRole('heading', { name: 'Guitar Not Found' }),
    ).toBeVisible();
  });
});
