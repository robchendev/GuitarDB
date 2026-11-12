import type { User } from '@/types/auth';

export function sessionUser(
  roles: string[] = [],
  overrides: Partial<User> = {},
): User {
  const payload = btoa(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, role: roles }),
  );
  return {
    id: 1,
    username: 'Author',
    token: `header.${payload}.${crypto.randomUUID()}`,
    ...overrides,
  };
}

export function json(value: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function requestUrl(input: RequestInfo | URL | undefined) {
  if (input === undefined) throw new Error('Expected a request URL.');
  return input instanceof Request ? input.url : input.toString();
}

export function requestBody(options: RequestInit | undefined): unknown {
  if (typeof options?.body !== 'string')
    throw new Error('Expected a JSON string request body.');
  return JSON.parse(options.body) as unknown;
}

export function page(
  items: unknown[],
  page = 1,
  pageSize = 20,
  totalItems = items.length,
) {
  return json(items, 200, {
    Pagination: JSON.stringify({
      currentPage: page,
      itemsPerPage: pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    }),
  });
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

export const guitar = {
  id: 7,
  name: 'Test guitar',
  description: 'Original paragraph',
  luthier: null,
  country: null,
};

export const revision = {
  ...guitar,
  id: 11,
  guitarId: 7,
  status: 'Pending',
  rowVersion: 42,
  version: null,
  parentRevisionId: null,
  comment: 'Explain this change',
  createdBy: 'Author',
  createdById: 1,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: null,
  updatedBy: null,
  updatedById: null,
};
