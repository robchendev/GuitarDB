import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { requestPage } from '@/lib/pagination';

export function getMyGuitaristLinkQueryOptions(userId: number | null) {
  return queryOptions({
    queryKey: ['guitarist-link', userId],
    enabled: userId !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          'guitarist-links/mine',
          z.object({
            link: z
              .object({
                guitaristId: z.number().int().positive(),
                name: z.string(),
                showUsername: z.boolean(),
              })
              .nullable(),
          }),
          { signal },
        )
      ).data,
  });
}
export function getGuitaristLinkUsersQueryOptions(
  username: string,
  page: number,
) {
  return queryOptions({
    queryKey: ['guitarist-link-users', username, page],
    queryFn: ({ signal }) =>
      requestPage(
        `guitarist-links/users?username=${encodeURIComponent(username)}&page=${page}&pageSize=20`,
        z.object({
          id: z.number().int().positive(),
          username: z.string().nullable(),
          guitaristId: z.number().int().nullable(),
          guitaristName: z.string().nullable(),
        }),
        { page, pageSize: 20 },
        signal,
      ),
  });
}
export function getGuitaristLinkRequestsQueryOptions(page: number) {
  return queryOptions({
    queryKey: ['guitarist-link-requests', page],
    queryFn: ({ signal }) =>
      requestPage(
        `guitarist-links/requests?page=${page}&pageSize=20`,
        z.object({
          id: z.number().int().positive(),
          userId: z.number().int().positive(),
          username: z.string().nullable(),
          guitaristId: z.number().int().positive(),
          guitaristName: z.string(),
          proof: z.string(),
          createdAt: z.string(),
          rowVersion: z.number().int().nonnegative(),
        }),
        { page, pageSize: 20 },
        signal,
      ),
  });
}
export function getGuitaristTargetsQueryOptions(query: string | null) {
  return queryOptions({
    queryKey: ['guitarist-link-targets', query],
    enabled: query !== null,
    queryFn: async ({ signal }) => {
      const search = query?.trim() ?? '';
      const params = new URLSearchParams({ page: '1', pageSize: '20' });
      if (search.startsWith('#')) {
        const id = search.slice(1).trim();
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2_147_483_647)
          throw new Error('Use # followed by a positive whole-number ID.');
        params.set('id', id);
      } else params.set('name', search);
      return (
        await requestPage(
          `guitarists?${params}`,
          z.object({ id: z.number().int().positive(), name: z.string() }),
          { page: 1, pageSize: 20 },
          signal,
        )
      ).items;
    },
  });
}
