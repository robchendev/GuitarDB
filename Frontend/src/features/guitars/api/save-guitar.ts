import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { guitarRevisionSchema } from '../types/revisions';

import { invalidateGuitarQueries } from './query-keys';

type GuitarInput = {
  name: string;
  description: string;
  comment: string;
  brandId: number | null;
  luthierId: number | null;
  countryId: string | null;
  guitarTypeId: number | null;
  guitarBodyShapeId: number | null;
  guitarBracingTypeId: number | null;
  numberOfStrings: number | null;
  numberOfFrets: number | null;
  scaleLength: number | null;
  isLeftHanded: boolean | null;
  weightGrams: number | null;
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
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: invalidateGuitarQueries,
  });
}
