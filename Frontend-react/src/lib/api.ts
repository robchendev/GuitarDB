import { z } from 'zod';
import { apiUrl } from './config';
import { ApiError } from './errors';
import { expireSession, getSession, signOut } from '../features/auth/session';

const problemSchema = z.object({
  errors: z.record(z.string(), z.array(z.string())).optional(),
  title: z.string().optional(),
});

async function responseError(response: Response) {
  const text = await response.text();
  const fallback =
    response.status === 401
      ? 'Unauthorized. Please sign in again.'
      : response.status === 404
        ? 'The requested resource was not found.'
        : response.status >= 500
          ? 'Something went wrong on the server. Please try again.'
          : `Request failed (${response.status}).`;
  if (response.status >= 500 || !text || text.trimStart().startsWith('<'))
    return fallback;
  if (!response.headers.get('Content-Type')?.includes('json')) return text;
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return fallback;
  }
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

type RequestOptions = RequestInit & { anonymous?: boolean };
export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  { anonymous = false, ...options }: RequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  expireSession();
  const token = anonymous ? undefined : getSession().user?.token;
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body) headers.set('Content-Type', 'application/json');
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
    if (
      response.status === 401 &&
      token &&
      getSession().user?.token === token
    ) {
      signOut('Your session is no longer authorized. Please sign in again.');
    }
    throw new ApiError(response.status, await responseError(response));
  }
  let value: unknown;
  try {
    value = (await response.json()) as unknown;
  } catch {
    throw new ApiError(502, 'GuitarDB returned an invalid JSON response.');
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new ApiError(502, 'GuitarDB returned an unexpected response.');
  return { data: parsed.data, headers: response.headers };
}
