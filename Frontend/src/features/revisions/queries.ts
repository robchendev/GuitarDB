import { queryOptions, useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from '../../lib/api';
import { requestPage } from '../../lib/pagination';
import type { PageParams } from '../../lib/pagination';
import { queryClient } from '../../lib/query-client';
import { getSession } from '../auth/session';
import {
  guitarDiffSchema,
  guitarRevisionSchema,
  revisionMetadataSchema,
} from './models';
import { ApiError } from '../../lib/errors';

export function guitarRevisionOptions(id: number | null) {
  return queryOptions({
    queryKey: ['guitars', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`guitars/revisions/${id}`, guitarRevisionSchema, {
          signal,
        })
      ).data,
  });
}
export function guitarDiffOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions({
    queryKey: ['guitars', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `guitars/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          guitarDiffSchema,
          { signal },
        )
      ).data,
  });
}
export function guitarHistoryOptions(id: number | null, params: PageParams) {
  return queryOptions({
    queryKey: ['guitars', 'history', id, params] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      const result = await requestPage(
        `guitars/${id}/revisions?committedOnly=true&page=${params.page}&pageSize=${params.pageSize}`,
        revisionMetadataSchema,
        params,
        signal,
      );
      const name = result.headers.get('Guitar-Name');
      if (!name)
        throw new ApiError(502, 'GuitarDB did not return the guitar name.');
      return { ...result, name };
    },
  });
}
const luthierSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});
export function luthierSearchOptions(name: string) {
  return queryOptions({
    queryKey: ['luthiers', 'lookup', name] as const,
    queryFn: async ({ signal }) =>
      (
        await request(
          `luthiers/?page=1&pageSize=5&name=${encodeURIComponent(name)}`,
          luthierSchema.array(),
          { signal },
        )
      ).data,
  });
}
export type GuitarInput = {
  name: string;
  description: string;
  comment: string;
  luthierId: number | null;
  countryId: string | null;
};
export function useSaveGuitar(
  mode: 'create' | 'edit' | 'revision',
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (input: GuitarInput) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'guitars/create'
          : mode === 'edit'
            ? `guitars/${id}/create-revision`
            : `guitars/revisions/${id}/edit`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, guitarRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify(
          mode === 'revision' ? { ...input, rowVersion } : input,
        ),
      });
      if (!token || getSession().user?.token !== token)
        throw new Error('Your session changed. Reload before continuing.');
      return result.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['guitars'] }),
        queryClient.invalidateQueries({ queryKey: ['revisions'] }),
      ]);
    },
  });
}
