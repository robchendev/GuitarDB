import toast from 'react-hot-toast';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { getLoadingProgress } from '@/stores/loading';
import {
  getServerDiagnostic,
  reportServerDiagnostic,
} from '@/stores/server-diagnostics';
import { getSession, setCurrentUser } from '@/stores/session';
import { deferred, json, sessionUser } from '@/testing/fixtures';

import { request } from './api-client';
import { requestPage } from './pagination';
import { queryClient } from './react-query';

afterEach(() => vi.useRealTimers());

describe('HTTP boundary', () => {
  it('validates successful data and sends the current bearer token with the JSON payload', async () => {
    const user = sessionUser();
    setCurrentUser(user);
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockResolvedValue(json({ id: 7 }));
    const response = await request(
      'guitars/create',
      z.object({ id: z.number() }),
      { method: 'POST', body: '{"name":"Model"}' },
    );
    expect(response.data).toEqual({ id: 7 });
    const options = fetch.mock.calls[0]?.[1];
    expect(new Headers(options?.headers).get('Authorization')).toBe(
      `Bearer ${user.token}`,
    );
    expect(new Headers(options?.headers).get('Content-Type')).toBe(
      'application/json',
    );
    expect(options?.body).toBe('{"name":"Model"}');
  });

  it('does not send an existing bearer token to anonymous account requests', async () => {
    setCurrentUser(sessionUser(['Admin']));
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockResolvedValue(json({ id: 7 }));
    await request('account/login', z.object({ id: z.number() }), {
      anonymous: true,
    });
    expect(
      new Headers(fetch.mock.calls[0]?.[1]?.headers).has('Authorization'),
    ).toBe(false);
  });

  it.each([
    [new Response('{', { status: 200 }), 'invalid JSON'],
    [json({ id: 'wrong' }), 'unexpected response'],
    [
      new Response('<html>upstream failure</html>', { status: 502 }),
      'Something went wrong on the server',
    ],
    [
      new Response('Name already exists', { status: 400 }),
      'Name already exists',
    ],
    [
      json(
        {
          title: 'Invalid input',
          errors: { Name: ['Name is required'], Comment: ['Explain why'] },
        },
        400,
      ),
      'Name is required Explain why',
    ],
    [json('Conflict: reload first', 409), 'Conflict: reload first'],
    [json({ title: 'Not available' }, 400), 'Not available'],
    [new Response('', { status: 404 }), 'not found'],
  ])(
    'surfaces invalid responses and actionable errors %#',
    async (response, message) => {
      vi.mocked(fetch).mockResolvedValue(response);
      await expect(
        request('guitars', z.object({ id: z.number() })),
      ).rejects.toThrow(message);
    },
  );

  it('surfaces network failures and suppresses notifications for an intentional abort', async () => {
    const notify = vi.spyOn(toast, 'error');
    vi.mocked(fetch).mockRejectedValue(new TypeError('network'));
    await expect(request('guitars', z.unknown())).rejects.toThrow(
      'Unable to reach GuitarDB',
    );
    expect(notify).toHaveBeenCalledOnce();
    notify.mockClear();
    const controller = new AbortController();
    controller.abort();
    const abort = new DOMException('Aborted', 'AbortError');
    vi.mocked(fetch).mockRejectedValue(abort);
    await expect(
      request('guitars', z.unknown(), { signal: controller.signal }),
    ).rejects.toBe(abort);
    expect(notify).not.toHaveBeenCalled();
  });

  it('an old in-flight 401 cannot sign out a newly changed session or show an old error', async () => {
    setCurrentUser(sessionUser([], { token: sessionUser().token + 'old' }));
    const pending = deferred<Response>();
    vi.mocked(fetch).mockReturnValue(pending.promise);
    const requestResult = request('guitars', z.unknown());
    const next = sessionUser(['Admin'], { id: 2, username: 'Next' });
    setCurrentUser(next);
    queryClient.setQueryData(['private-revisions'], ['new session result']);
    reportServerDiagnostic({
      statusCode: 500,
      message: 'New diagnostic',
      details: null,
    });
    const notify = vi.spyOn(toast, 'error');
    pending.resolve(json('Unauthorized', 401));
    await expect(requestResult).rejects.toThrow('Unauthorized');
    expect(getSession().user).toEqual(next);
    expect(queryClient.getQueryData(['private-revisions'])).toEqual([
      'new session result',
    ]);
    expect(getServerDiagnostic()?.message).toBe('New diagnostic');
    expect(notify).not.toHaveBeenCalled();
  });

  it('a current 401 invalidates credentials and clears private query and diagnostic state', async () => {
    const notify = vi.spyOn(toast, 'error');
    setCurrentUser(sessionUser(['Admin']));
    queryClient.setQueryData(['private-revisions'], ['private result']);
    reportServerDiagnostic({
      statusCode: 500,
      message: 'Private diagnostic',
      details: 'details',
    });
    vi.mocked(fetch).mockResolvedValue(json('Unauthorized', 401));
    await expect(request('account/checkAuth', z.unknown())).rejects.toThrow(
      'Unauthorized',
    );
    expect(getSession().user).toBeNull();
    expect(getSession().signInAgainFor).toBe(1);
    expect(localStorage.getItem('user')).toBe('{"signInAgainFor":1}');
    expect(notify).toHaveBeenCalledExactlyOnceWith('Unauthorized', {
      id: 'Unauthorized',
    });
    expect(queryClient.getQueryData(['private-revisions'])).toBeUndefined();
    expect(getServerDiagnostic()).toBeNull();
  });

  it('only a current Admin session receives structured server diagnostics', async () => {
    setCurrentUser(sessionUser(['Admin']));
    vi.mocked(fetch).mockResolvedValue(
      json(
        {
          statusCode: 500,
          message: 'Failure',
          details: 'Admin-only diagnostic',
        },
        500,
      ),
    );
    await expect(request('guitars', z.unknown())).rejects.toThrow(
      'Something went wrong',
    );
    expect(getServerDiagnostic()?.details).toBe('Admin-only diagnostic');
    setCurrentUser(sessionUser(['Moderator']));
    vi.mocked(fetch).mockResolvedValue(
      json({ statusCode: 500, message: 'Failure', details: 'private' }, 500),
    );
    await expect(request('guitars', z.unknown())).rejects.toThrow(
      'Something went wrong',
    );
    expect(getServerDiagnostic()).toBeNull();
  });

  it('overlapping success and failed requests leave loading visible until all finish and then clear it', async () => {
    vi.useFakeTimers();
    const one = deferred<Response>();
    const two = deferred<Response>();
    vi.mocked(fetch)
      .mockReturnValueOnce(one.promise)
      .mockReturnValueOnce(two.promise);
    const first = request('guitars', z.unknown());
    const second = request('users', z.unknown());
    expect(getLoadingProgress().visible).toBe(true);
    one.resolve(json([]));
    await first;
    vi.advanceTimersByTime(500);
    expect(getLoadingProgress().visible).toBe(true);
    two.resolve(json('Not available', 400));
    await expect(second).rejects.toThrow('Not available');
    vi.advanceTimersByTime(401);
    expect(getLoadingProgress()).toEqual({ value: 0, visible: false });
  });
});

describe('paged response contract', () => {
  const params = { page: 2, pageSize: 5 };
  const valid = {
    currentPage: 2,
    itemsPerPage: 5,
    totalItems: 7,
    totalPages: 2,
  };
  it('returns validated items and matching page metadata', async () => {
    vi.mocked(fetch).mockResolvedValue(
      json([{ id: 7 }], 200, { Pagination: JSON.stringify(valid) }),
    );
    const response = await requestPage(
      'guitars',
      z.object({ id: z.number() }),
      params,
      new AbortController().signal,
    );
    expect(response.items).toEqual([{ id: 7 }]);
    expect(response.pagination).toEqual(valid);
  });

  it('rejects a response with more items than the requested page size', async () => {
    vi.mocked(fetch).mockResolvedValue(
      json(
        Array.from({ length: 6 }, (_, id) => ({ id })),
        200,
        { Pagination: JSON.stringify(valid) },
      ),
    );
    await expect(
      requestPage(
        'guitars',
        z.object({ id: z.number() }),
        params,
        new AbortController().signal,
      ),
    ).rejects.toThrow('valid pagination data');
  });

  it.each([
    null,
    '{',
    '{}',
    JSON.stringify({ ...valid, currentPage: 1 }),
    JSON.stringify({ ...valid, itemsPerPage: 10 }),
    JSON.stringify({ ...valid, totalPages: 7 }),
    JSON.stringify({ ...valid, totalItems: -1 }),
  ])(
    'rejects missing, malformed or inconsistent headers %s',
    async (pagination) => {
      vi.mocked(fetch).mockResolvedValue(
        json([], 200, pagination === null ? {} : { Pagination: pagination }),
      );
      await expect(
        requestPage(
          'guitars',
          z.unknown(),
          params,
          new AbortController().signal,
        ),
      ).rejects.toThrow('pagination data');
    },
  );
});
