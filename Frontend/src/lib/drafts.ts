import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useWatch, type FieldValues, type Control } from 'react-hook-form';
import { z } from 'zod';

import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';
import { ApiError } from '@/utils/errors';

import { request } from './api-client';
import { queryClient } from './react-query';

const draftSchema = z.object({
  id: z.number().int().positive(),
  rowVersion: z.number().int().nonnegative(),
  status: z.string(),
  parentRevisionId: z.number().int().nullable(),
});
type SavedDraft = z.infer<typeof draftSchema>;
type DraftSource = {
  id: number;
  status?: string;
  rowVersion?: number;
  parentRevisionId?: number | null;
  baseRevisionId?: number | null | undefined;
};

export type DraftOptions<Input> = {
  resource: string;
  entityId: number | null;
  baseRevisionId: number | null;
  initial: SavedDraft | null;
  content: (values: Input) => object;
};

export function draftOptions<Input extends FieldValues>(
  resource: string,
  mode: EditorMode,
  initial: DraftSource | null,
  entityId: number | null,
  content: (values: Input) => object = (values) => values,
): DraftOptions<Input> | undefined {
  if (mode === 'revision' && initial?.status !== 'Draft') return undefined;
  const saved = initial?.status === 'Draft' ? draftSchema.parse(initial) : null;
  return {
    resource,
    entityId,
    content,
    initial: saved,
    baseRevisionId: saved?.parentRevisionId ?? initial?.baseRevisionId ?? null,
  };
}

export function useDraftSession<
  Input extends FieldValues,
  Output extends FieldValues = Input,
>(
  control: Control<Input, unknown, Output>,
  getValues: () => Input,
  options: DraftOptions<Input> | undefined,
  pending: boolean,
) {
  const serialized = useWatch({
    control,
    compute: (values: Input) =>
      options ? JSON.stringify(options.content(values)) : '',
  });
  const [saved, setSaved] = useState(options?.initial ?? null);
  const [fingerprint, setFingerprint] = useState(serialized);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [reviewBase, setReviewBase] = useState<number | null>(null);
  const [conflict, setConflict] = useState(false);
  const latest = useRef(saved);
  const lastFingerprint = useRef(fingerprint);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const blocked = useRef(false);
  const acknowledgedBase = useRef<number | null>(null);
  const environment = useRef({ options, getValues, pending, serialized });
  useLayoutEffect(() => {
    environment.current = { options, getValues, pending, serialized };
  }, [options, getValues, pending, serialized]);

  const write = useCallback((submit: boolean): Promise<boolean> => {
    if (inFlight.current) return inFlight.current;
    const current = environment.current;
    const settings = current.options;
    if (!settings || current.pending || blocked.current)
      return Promise.resolve(false);
    const content = settings.content(current.getValues());
    const body = JSON.stringify(content);
    const snapshot = latest.current;
    if (!submit && snapshot && body === lastFingerprint.current)
      return Promise.resolve(true);
    if (!submit && !snapshot && body === lastFingerprint.current)
      return Promise.resolve(true);
    setSaving(true);
    setError(null);
    const token = getSession().user?.token;
    const operation = (async () => {
      try {
        const path = snapshot
          ? `${settings.resource}/revisions/${snapshot.id}/edit${submit ? '?submit=true' : ''}`
          : `${settings.resource}/${settings.entityId === null ? 'create' : `${settings.entityId}/create-revision`}?draft=true`;
        const result = await request(path, draftSchema, {
          method: snapshot ? 'PATCH' : 'POST',
          body: JSON.stringify({
            ...content,
            rowVersion: snapshot?.rowVersion,
            baseRevisionId: acknowledgedBase.current ?? settings.baseRevisionId,
          }),
        });
        assertCurrentSession(token);
        latest.current = result.data;
        lastFingerprint.current = body;
        setSaved(result.data);
        setFingerprint(body);
        setSavedAt(new Date().toISOString());
        await queryClient.invalidateQueries({
          queryKey: ['revisions', 'drafts'],
        });
        if (submit) {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: [settings.resource] }),
            queryClient.invalidateQueries({ queryKey: ['revisions'] }),
          ]);
        }
        return true;
      } catch (failure) {
        const problem =
          failure instanceof Error
            ? failure
            : new Error('Unable to save draft.');
        setError(problem);
        if (problem instanceof ApiError && problem.status === 409) {
          blocked.current = true;
          setConflict(true);
          if (snapshot && settings.entityId !== null) {
            try {
              const remote = (
                await request(
                  `${settings.resource}/revisions/${snapshot.id}`,
                  draftSchema,
                )
              ).data;
              if (remote.rowVersion === snapshot.rowVersion) {
                const entity = (
                  await request(
                    `${settings.resource}/${settings.entityId}`,
                    z.object({
                      baseRevisionId: z.number().int().positive(),
                    }),
                  )
                ).data;
                setReviewBase(entity.baseRevisionId);
              }
            } catch (detailsError) {
              setError(
                detailsError instanceof Error
                  ? detailsError
                  : new Error('Unable to load current draft context.'),
              );
            }
          }
        }
        return false;
      } finally {
        inFlight.current = null;
        setSaving(false);
      }
    })();
    inFlight.current = operation;
    return operation;
  }, []);

  const enabled = options !== undefined;
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      if (
        environment.current.serialized !== lastFingerprint.current &&
        !environment.current.pending
      )
        void write(false);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [enabled, write]);

  return {
    enabled,
    saved,
    saving,
    error,
    savedAt,
    reviewBase,
    dirty: enabled && serialized !== fingerprint,
    shouldBlock: () =>
      Boolean(environment.current.options) &&
      environment.current.serialized !== lastFingerprint.current,
    prepareSubmission: () => {
      const submitted = environment.current.serialized;
      return () => {
        lastFingerprint.current = submitted;
        setFingerprint(submitted);
      };
    },
    conflict,
    save: () => write(false),
    submit: async () => {
      if (inFlight.current) await inFlight.current;
      return write(true);
    },
    acknowledgeBase: () => {
      acknowledgedBase.current = reviewBase;
      blocked.current = false;
      setError(null);
      setConflict(false);
      setReviewBase(null);
    },
  };
}
