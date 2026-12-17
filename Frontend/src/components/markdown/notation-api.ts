import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { useAuth } from '@/lib/auth';

export const notationSchema = z.object({
  version: z.literal(1),
  engine: z.literal('alphatab-1.9.0'),
  score: z
    .object({
      masterbars: z.array(z.unknown()).min(1).max(1024),
      tracks: z.array(z.unknown()).min(1).max(16),
    })
    .passthrough(),
});

export type Notation = z.infer<typeof notationSchema>;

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
