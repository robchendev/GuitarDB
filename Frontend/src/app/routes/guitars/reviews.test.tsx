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
import type { SoundProfileVote } from '@/features/guitars/types/sound-profile';
import { queryClient } from '@/lib/react-query';
import {
  emptySoundProfile,
  soundProfileValuesSchema,
} from '@/lib/sound-profile/values';
import { getSession, setCurrentUser } from '@/stores/session';
import {
  guitar,
  json,
  page,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import GuitarReviewRoute from './review';
import GuitarReviewsRoute from './reviews';

function profile(values: Partial<SoundProfileVote> = {}): SoundProfileVote {
  return {
    ...emptySoundProfile,
    review: 'A review.',
    userId: 2,
    username: 'Player',
    updatedAt: '2026-12-01T10:00:00Z',
    rowVersion: 1,
    ...values,
  };
}

function mockApi(rows: SoundProfileVote[] = []) {
  const state: {
    rows: SoundProfileVote[];
    failure: 'offline' | 'server' | null;
  } = { rows, failure: null };
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) =>
      Promise.resolve().then(() => {
        const url = new URL(requestUrl(input));
        const method = options?.method ?? 'GET';
        const reviews = '/api/guitars/7/reviews';
        const writes = '/api/guitars/7/sound-profiles';
        const actor = getSession().user?.id;
        const staff = getSession().roles.some(
          (role) => role === 'Moderator' || role === 'Admin',
        );
        let mine = state.rows.find((p) => p.userId === actor);
        if (method !== 'GET' && state.failure) {
          if (state.failure === 'offline')
            throw new TypeError('Network unavailable.');
          return json('Save failed', 500);
        }
        if (url.pathname === '/api/guitars/7') return json(guitar);
        if (url.pathname === reviews) {
          const current = Number(url.searchParams.get('page'));
          const visible = state.rows.filter(
            (p) => p.review && (staff || !p.isHidden),
          );
          return page(
            visible.slice((current - 1) * 10, current * 10).map((p) => ({
              userId: p.userId,
              username: p.username,
              updatedAt: p.updatedAt,
              excerpt: p.review!.slice(0, 300),
              hasMore: p.review!.length > 300,
              ...(staff ? { isHidden: p.isHidden ?? false } : {}),
            })),
            current,
            10,
            visible.length,
          );
        }
        if (url.pathname === `${reviews}/mine`)
          return json({
            review: mine?.review ?? null,
            isHidden: mine?.isHidden ?? false,
          });
        if (/^\/api\/reviews\/\d+\/comments$/.test(url.pathname))
          return json({
            posts: [],
            page: 1,
            totalPages: 0,
            totalCount: 0,
            canReply: Boolean(actor),
            canModerate: staff,
            isFollowing: false,
          });
        if (url.pathname.startsWith(reviews + '/')) {
          const author = state.rows.find(
            (p) => p.userId === Number(url.pathname.slice(reviews.length + 1)),
          );
          if (
            !author?.review ||
            (author.isHidden && !staff && actor !== author.userId)
          )
            return json('Review not found.', 404);
          const ratings = soundProfileValuesSchema.parse(author);
          return json({
            id: author.userId,
            userId: author.userId,
            username: author.username,
            updatedAt: author.updatedAt,
            review: author.review,
            soundProfile: Object.values(ratings).some((v) => v !== null)
              ? ratings
              : null,
            ...(staff || actor === author.userId
              ? {
                  isHidden: author.isHidden ?? false,
                  rowVersion: author.rowVersion,
                }
              : {}),
          });
        }
        if (url.pathname === `${writes}/mine/review` && method === 'PUT') {
          if (!actor)
            throw new Error(
              'Review writes require an authenticated test actor.',
            );
          const body = requestBody(options) as { review: string };
          if (mine) mine.review = body.review;
          else {
            mine = profile({
              userId: actor,
              username: 'Author',
              review: body.review,
            });
            state.rows.push(mine);
          }
          return json(true);
        }
        if (url.pathname === `${writes}/mine/review` && method === 'DELETE') {
          if (mine) {
            mine.review = null;
            if (
              Object.values(soundProfileValuesSchema.parse(mine)).every(
                (v) => v === null,
              )
            )
              state.rows = state.rows.filter((p) => p !== mine);
          }
          return new Response(null, { status: 204 });
        }
        if (
          url.pathname.startsWith('/api/moderation/reviews/') &&
          method === 'PUT'
        ) {
          const target = state.rows.find(
            (p) => p.userId === Number(url.pathname.split('/').at(-1)),
          )!;
          target.isHidden = (
            requestBody(options) as { isHidden: boolean }
          ).isHidden;
          target.rowVersion = (target.rowVersion ?? 0) + 1;
          return json(target.rowVersion);
        }
        if (url.pathname.startsWith(writes + '/') && method === 'DELETE') {
          state.rows = state.rows.filter(
            (p) => p.userId !== Number(url.pathname.split('/').at(-1)),
          );
          return new Response(null, { status: 204 });
        }
        throw new Error(`Unexpected request: ${method} ${url.pathname}`);
      }),
    );
  return {
    state,
    fetch,
    writes: () =>
      fetch.mock.calls.filter(
        ([, options]) =>
          options?.method === 'PUT' || options?.method === 'DELETE',
      ),
  };
}

function renderReviews(path = '/guitars/7/reviews') {
  return renderRoute(<GuitarReviewsRoute />, path, '/guitars/:id/reviews', [
    { path: '/guitars/:id/reviews/:userId', element: <GuitarReviewRoute /> },
  ]);
}

async function editor() {
  await userEvent.click(
    await screen.findByRole('button', {
      name: /Write a review|Edit my review/,
    }),
  );
  return screen.findByRole('form', { name: 'Your review' });
}

function permissions(values: {
  canVote?: boolean;
  canReview?: boolean;
  reviewsPaused?: boolean;
}) {
  queryClient.setQueryData(['contribution-permissions', 1], {
    canEdit: true,
    canVote: true,
    canReview: true,
    editingPaused: false,
    reviewsPaused: false,
    isModerator: false,
    ...values,
  });
}

describe('independent guitar reviews', () => {
  it('paginates excerpts without fetching full reviews or votes and loads only the selected authors full review and signed ratings', async () => {
    setCurrentUser(sessionUser());
    queryClient.setQueryData(soundProfileKeys.mine(7, 1), {
      profile: profile({ userId: 1, tone: 10 }),
    });
    const full = 'An excerpt. ' + 'x'.repeat(650);
    const api = mockApi([
      profile({ tone: 0, sustain: 5, review: full }),
      ...Array.from({ length: 10 }, (_, i) =>
        profile({
          userId: i + 3,
          username: `Reviewer-${i}`,
          review: `Review ${i}.`,
        }),
      ),
    ]);
    const user = userEvent.setup();
    renderReviews();
    await screen.findByRole('link', { name: 'Read review by Player' });
    expect(screen.getByText(full.slice(0, 300) + '...')).toBeVisible();
    expect(
      api.fetch.mock.calls.map(
        ([input]) => new URL(requestUrl(input)).pathname,
      ),
    ).toEqual(['/api/guitars/7', '/api/guitars/7/reviews']);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByText('Review 9.');
    await user.click(screen.getByRole('button', { name: 'Prev' }));
    await user.click(
      await screen.findByRole('link', { name: 'Read review by Player' }),
    );
    expect(await screen.findByText(full)).toBeVisible();
    const vote = screen.getByRole('region', {
      name: 'Sound profile by Player',
    });
    expect(within(vote).getByRole('meter', { name: 'Tone' })).toHaveAttribute(
      'aria-valuenow',
      '-5',
    );
    expect(
      within(vote).getByRole('meter', { name: 'Sustain' }),
    ).toHaveAttribute('aria-valuenow', '0');
    expect(
      api.fetch.mock.calls.filter(
        ([input]) =>
          new URL(requestUrl(input)).pathname === '/api/guitars/7/reviews/2',
      ),
    ).toHaveLength(1);
    expect(
      api.fetch.mock.calls.some(([input]) =>
        requestUrl(input).includes('sound-profiles'),
      ),
    ).toBe(false);
  });

  it('validates and publishes a review without rating interaction or any vote request', async () => {
    setCurrentUser(sessionUser());
    permissions({ canVote: false });
    const api = mockApi();
    const user = userEvent.setup();
    renderReviews();
    const form = await editor();
    const text = within(form).getByRole('textbox', { name: 'Review' });
    fireEvent.change(text, { target: { value: ' \t\n' } });
    expect(
      within(form).getByRole('button', { name: 'Save review' }),
    ).toBeDisabled();
    fireEvent.change(text, { target: { value: 'x'.repeat(10001) } });
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '10,000 characters',
    );
    expect(api.writes()).toHaveLength(0);
    const maximum = 'a' + ' '.repeat(9998) + 'b';
    fireEvent.change(text, { target: { value: maximum } });
    await user.click(within(form).getByRole('button', { name: 'Save review' }));
    await screen.findByRole('link', { name: 'Read review by Author' });
    expect(requestBody(api.writes()[0]?.[1])).toEqual({ review: maximum });
    expect(requestUrl(api.writes()[0]?.[0])).toMatch(/\/mine\/review$/);
    await user.click(
      screen.getByRole('link', { name: 'Read review by Author' }),
    );
    expect(
      await screen.findByText(maximum, { normalizer: (value) => value }),
    ).toBeVisible();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
  });

  it.each([
    {
      restrictions: { canReview: false, canVote: false },
      path: '/guitars/7/reviews/1',
    },
    { restrictions: { reviewsPaused: true }, path: '/guitars/7/reviews' },
  ])(
    'allows restricted owner review retraction at $path and preserves ratings and hiding',
    async ({ restrictions, path }) => {
      setCurrentUser(sessionUser());
      permissions(restrictions);
      const api = mockApi([
        profile({ userId: 1, username: 'Author', tone: 8, isHidden: true }),
      ]);
      const user = userEvent.setup();
      const { router } = renderReviews(path);
      const form = await editor();
      await user.click(
        within(form).getByRole('button', { name: 'Remove my review' }),
      );
      expect(api.writes()).toHaveLength(0);
      await user.click(
        within(form).getByRole('button', { name: 'Confirm removal' }),
      );
      await waitFor(() =>
        expect(screen.queryByRole('form')).not.toBeInTheDocument(),
      );
      expect(api.state.rows[0]).toMatchObject({
        tone: 8,
        review: null,
        isHidden: true,
      });
      expect(requestUrl(api.writes()[0]?.[0])).toMatch(/\/mine\/review$/);
      expect(api.writes()[0]?.[1]?.method).toBe('DELETE');
      expect(router.state.location.pathname).toBe('/guitars/7/reviews');
    },
  );

  it.each(['server', 'offline'] as const)(
    'retains failed review edits after %s, preserves newer ratings and retries only explicitly',
    async (failure) => {
      setCurrentUser(sessionUser());
      const api = mockApi([
        profile({ userId: 1, username: 'Author', tone: 1, isHidden: true }),
      ]);
      api.state.failure = failure;
      const user = userEvent.setup();
      renderReviews();
      const form = await editor();
      const text = within(form).getByRole('textbox', { name: 'Review' });
      fireEvent.change(text, { target: { value: 'Unsaved replacement.' } });
      try {
        if (failure === 'offline') act(() => onlineManager.setOnline(false));
        await user.click(
          within(form).getByRole('button', { name: 'Save review' }),
        );
        expect(await screen.findByRole('alert')).toBeVisible();
        expect(text).toHaveValue('Unsaved replacement.');
        api.state.rows[0]!.tone = 10;
        api.state.failure = null;
        await act(async () => {
          onlineManager.setOnline(true);
          await queryClient.resumePausedMutations();
        });
        expect(api.writes()).toHaveLength(1);
        await user.click(
          within(form).getByRole('button', { name: 'Save review' }),
        );
        await waitFor(() =>
          expect(screen.queryByRole('form')).not.toBeInTheDocument(),
        );
        expect(api.state.rows[0]).toMatchObject({
          tone: 10,
          review: 'Unsaved replacement.',
          isHidden: true,
        });
        expect(requestBody(api.writes()[1]?.[1])).toEqual({
          review: 'Unsaved replacement.',
        });
      } finally {
        act(() => onlineManager.setOnline(true));
      }
    },
  );

  it('discards the prior accounts open editor instead of applying its text to another account', async () => {
    setCurrentUser(sessionUser());
    const api = mockApi([
      profile({ userId: 1, review: 'First review' }),
      profile({ userId: 2, review: 'Second review' }),
    ]);
    renderReviews();
    const first = await editor();
    fireEvent.change(within(first).getByRole('textbox', { name: 'Review' }), {
      target: { value: 'Unsaved first account text' },
    });
    act(() => setCurrentUser(sessionUser([], { id: 2, username: 'Second' })));
    await waitFor(() =>
      expect(screen.queryByRole('form')).not.toBeInTheDocument(),
    );
    const second = await editor();
    expect(within(second).getByRole('textbox', { name: 'Review' })).toHaveValue(
      'Second review',
    );
    expect(api.writes()).toHaveLength(0);
    act(() => setCurrentUser(sessionUser()));
    await waitFor(() =>
      expect(screen.queryByRole('form')).not.toBeInTheDocument(),
    );
    const restored = await editor();
    expect(
      within(restored).getByRole('textbox', { name: 'Review' }),
    ).toHaveValue('Unsaved first account text');
  });

  it('keeps hidden detail unavailable publicly and lets moderators restore, hide and delete the whole contribution', async () => {
    const api = mockApi([profile({ tone: 0, isHidden: true })]);
    const { router } = renderReviews('/guitars/7/reviews/2');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Review not found.',
    );
    act(() => setCurrentUser(sessionUser(['Moderator'])));
    await act(() => router.navigate('/guitars/7/reviews/2'));
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: 'Restore review' }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Hide review' }),
    );
    await screen.findByRole('button', { name: 'Restore review' });
    expect(api.state.rows[0]).toMatchObject({ tone: 0, isHidden: true });
    await user.click(
      screen.getByRole('button', { name: 'Delete sound profile by Player' }),
    );
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/guitars/7/reviews'),
    );
    expect(await screen.findByText('No reviews on this page.')).toBeVisible();
    expect(api.state.rows).toHaveLength(0);
  });
});
