import toast from 'react-hot-toast';
import { z } from 'zod';

import { notifyRateLimit } from '@/components/ui/notifications/notify-rate-limit';
import { apiUrl } from '@/config/env';
import { beginRequest } from '@/stores/loading';
import { reportServerDiagnostic } from '@/stores/server-diagnostics';
import { expireSession, getSession, requireSignIn } from '@/stores/session';
import { ApiError } from '@/utils/errors';

import { rateLimitMessage, retryAfterSeconds } from './rate-limit';

const problemSchema = z.object({
  errors: z.record(z.string(), z.array(z.string())).optional(),
  title: z.string().optional(),
});

const diagnosticSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  details: z.string().nullable(),
});

async function responseError(
  response: Response,
  requestToken: string | undefined,
) {
  const text = await response.text();
  const fallback =
    response.status === 401
      ? 'Unauthorized. Please sign in again.'
      : response.status === 404
        ? 'The requested resource was not found.'
        : response.status >= 500
          ? 'Something went wrong on the server. Please try again.'
          : `Request failed (${response.status}).`;
  let value: unknown;
  if (response.headers.get('Content-Type')?.includes('json') && text) {
    try {
      value = JSON.parse(text) as unknown;
    } catch {
      value = undefined;
    }
  }
  if (response.status >= 500) {
    if (
      requestToken &&
      getSession().user?.token === requestToken &&
      getSession().roles.includes('Admin')
    ) {
      const parsed = diagnosticSchema.safeParse(value);
      reportServerDiagnostic(
        parsed.success
          ? { ...parsed.data, statusCode: response.status }
          : {
              statusCode: response.status,
              message: fallback,
              details:
                'The server did not return a structured diagnostic payload.',
            },
      );
    }
    return fallback;
  }
  if (!text || text.trimStart().startsWith('<')) return fallback;
  if (!response.headers.get('Content-Type')?.includes('json')) return text;
  if (typeof value === 'string') return value;
  const problem = problemSchema.safeParse(value);
  return problem.success
    ? Object.values(problem.data.errors ?? {})
        .flat()
        .join(' ') ||
        problem.data.title ||
        fallback
    : fallback;
}

export type RequestOptions = RequestInit & {
  anonymous?: boolean;
};

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  const identity = getSession().user?.token;
  const finish = beginRequest();
  try {
    return await performRequest(path, schema, options);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status !== 404 &&
      !options.signal?.aborted &&
      (getSession().user?.token === identity ||
        (error.status === 401 && !getSession().user)) &&
      !(error.status === 500 && getSession().roles.includes('Admin'))
    ) {
      if (error.status === 429) notifyRateLimit(error.message);
      else toast.error(error.message, { id: error.message });
    }
    throw error;
  } finally {
    finish();
  }
}

async function performRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  { anonymous = false, ...options }: RequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  expireSession();
  const token = anonymous ? undefined : getSession().user?.token;
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(new URL(path, apiUrl), { ...options, headers });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(
      0,
      'Unable to reach GuitarDB. Check your connection and try again.',
    );
  }
  if (!response.ok) {
    if (response.status === 429) {
      const retryAfter = retryAfterSeconds(response.headers);
      throw new ApiError(429, rateLimitMessage(retryAfter), retryAfter);
    }
    if (
      response.status === 401 &&
      token &&
      getSession().user?.token === token
    ) {
      requireSignIn();
    }
    throw new ApiError(response.status, await responseError(response, token));
  }
  let value: unknown;
  try {
    const text = await response.text();
    value = text.trim() ? (JSON.parse(text) as unknown) : undefined;
  } catch {
    throw new ApiError(502, 'GuitarDB returned an invalid JSON response.');
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new ApiError(502, 'GuitarDB returned an unexpected response.');
  return { data: parsed.data, headers: response.headers };
}
