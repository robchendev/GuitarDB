import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { useAuth } from '@/lib/auth';
import { assertCurrentSession, getSession } from '@/stores/session';

const metadataSchema = z.object({
  id: z.string().uuid(),
  formatVersion: z.literal(1),
  barCount: z.number().int().positive(),
  noteCount: z.number().int().nonnegative(),
  trackCount: z.number().int().positive(),
});

export const notationSchema = z.object({
  version: z.literal(1),
  engine: z.literal('alphatab-1.9.0'),
  score: z
    .object({
      masterbars: z.array(z.unknown()).min(1).max(1024),
      tracks: z
        .array(
          z
            .object({
              staves: z
                .array(
                  z
                    .object({
                      showstandardnotation: z.boolean().default(true),
                      showtablature: z.boolean().default(true),
                      ispercussion: z.boolean().default(false),
                      stringtuning: z
                        .object({ tunings: z.array(z.number()).default([]) })
                        .passthrough()
                        .default({ tunings: [] }),
                    })
                    .passthrough(),
                )
                .min(1),
            })
            .passthrough(),
        )
        .min(1)
        .max(16),
    })
    .passthrough(),
});

export type Notation = z.infer<typeof notationSchema>;

export async function uploadNotation(file: File, signal: AbortSignal) {
  const token = getSession().user?.token;
  const body = new FormData();
  body.set('file', file);
  const result = await request('notationScores', metadataSchema, {
    method: 'POST',
    body,
    signal,
  });
  assertCurrentSession(token);
  return result.data;
}

export async function getNotation(id: string, signal: AbortSignal) {
  return (await request(`notationScores/${id}`, notationSchema, { signal }))
    .data;
}

export function useNotation(id: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['notation', id, user?.id ?? null],
    queryFn: ({ signal }) => getNotation(id, signal),
    staleTime: Infinity,
    retry: false,
  });
}
