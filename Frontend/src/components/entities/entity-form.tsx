import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import type { DefaultValues, FieldValues } from 'react-hook-form';
import type { z } from 'zod';

import { EditorSignInNotice } from '@/components/auth/editor-sign-in-notice';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';
import type { EditorMode } from '@/types/entities';
import { useDraftSession, type DraftOptions } from '@/lib/drafts';
import { ApiError } from '@/utils/errors';
import {
  entityLockQueryOptions,
  useContributionPermissions,
} from '@/lib/contribution-permissions';

import styles from './entity-form.module.css';
import { DraftNavigationGuard } from './draft-navigation-guard';

export type PublicationStatus = 'valid' | 'checking' | 'invalid';

export function EntityForm<
  Input extends FieldValues,
  Output extends FieldValues = Input,
>({
  label,
  mode,
  revisionVersion,
  id,
  schema,
  defaultValues,
  unchanged,
  onSubmit,
  pending,
  error,
  reload,
  reloading,
  children,
  draft,
  revertVersion,
  publicationStatus = 'valid',
  validationSummary,
}: {
  label: string;
  mode: EditorMode;
  revisionVersion: number | null;
  id: number | null;
  schema: z.ZodType<Output, Input>;
  defaultValues: DefaultValues<Input> & { name: string };
  unchanged: (values: Input) => boolean;
  onSubmit: (
    values: Output & { baseRevisionId?: number },
    markSubmitted: () => void,
  ) => void;
  pending: boolean;
  error: Error | null;
  reload: () => void;
  reloading: boolean;
  children: ReactNode;
  draft?: DraftOptions<Input> | undefined;
  revertVersion?: number | undefined;
  publicationStatus?: PublicationStatus;
  validationSummary?: string;
}) {
  const headingId = useId();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const noChanges = useWatch({ control: form.control, compute: unchanged });
  const reverting = revertVersion !== undefined;
  const drafts = useDraftSession(
    form.control,
    form.getValues,
    draft,
    pending,
    reverting,
  );
  const navigate = useNavigate();
  const { signInAgainFor } = useAuth();
  const locked = signInAgainFor !== null;
  const permissions = useContributionPermissions();
  const entityLock = useQuery(
    entityLockQueryOptions(
      label,
      draft?.entityId ?? (mode === 'edit' ? id : null),
    ),
  );
  const permission = permissions.data;
  const publicationRestriction =
    permission && !permission.canEdit
      ? 'Your account cannot publish entity changes. You can still save a private draft.'
      : permission && !permission.isModerator && permission.editingPaused
        ? 'Contributor editing is temporarily paused. You can still save a private draft.'
        : permission && !permission.isModerator && entityLock.data?.isLocked
          ? 'This entry is locked. You can still save a private draft; only moderators can publish changes.'
          : null;
  const conflict = error instanceof ApiError && error.status === 409;
  const showDraftStatus =
    drafts.enabled &&
    (drafts.saving ||
      drafts.dirty ||
      drafts.error !== null ||
      drafts.saved !== null);
  const action = mode === 'create' ? 'Create' : 'Edit';
  const subject = `${label.toLowerCase()}${mode === 'revision' ? ' revision' : ''}`;
  const title =
    mode === 'create'
      ? `${action} ${subject}`
      : mode === 'revision'
        ? revisionVersion === null
          ? `Edit draft revision of ${defaultValues.name}`
          : `Edit revision v${revisionVersion} of ${defaultValues.name}`
        : `Edit ${defaultValues.name}`;
  return (
    <FormProvider {...form}>
      <form
        className={styles.form}
        noValidate
        aria-busy={pending || drafts.saving}
        aria-labelledby={headingId}
        onSubmit={(event) =>
          void form.handleSubmit(async (values) => {
            if (
              locked ||
              publicationStatus !== 'valid' ||
              publicationRestriction ||
              pending ||
              drafts.saving ||
              drafts.conflict
            )
              return;
            if (!drafts.saved) {
              const baseRevisionId = draft?.baseRevisionId;
              onSubmit(
                mode === 'edit' && baseRevisionId != null
                  ? { ...values, baseRevisionId }
                  : values,
                drafts.prepareSubmission(),
              );
              return;
            }
            if (await drafts.submit()) {
              void navigate(
                `/${draft?.resource}/${draft?.entityId ?? 'new'}/revisions/${drafts.saved.id}`,
              );
            }
          })(event)
        }
      >
        <header className={styles.heading}>
          <h1 id={headingId}>{title}</h1>
          {reverting && (
            <p>
              Starting from version {revertVersion}. Saving creates a new
              revision and preserves the revisions that came after it.
            </p>
          )}
        </header>
        {children}
        <footer className={styles.footer}>
          {publicationRestriction && (
            <p role="status">{publicationRestriction}</p>
          )}
          {permissions.isError && (
            <ErrorPanel
              error={permissions.error}
              retry={() => void permissions.refetch()}
            />
          )}
          {entityLock.isError && (
            <ErrorPanel
              error={entityLock.error}
              retry={() => void entityLock.refetch()}
            />
          )}
          {showDraftStatus && (
            <section aria-label="Private draft">
              <p role="status">
                {drafts.saving
                  ? 'Saving draft...'
                  : drafts.error
                    ? 'Draft save failed.'
                    : drafts.dirty
                      ? 'Unsaved changes.'
                      : drafts.savedAt
                        ? `Draft saved at ${new Date(drafts.savedAt).toLocaleTimeString()}.`
                        : 'Saved draft loaded.'}
              </p>
              {drafts.saved && (
                <>
                  {mode === 'revision' ? (
                    <button
                      type="button"
                      className={actions.secondary}
                      disabled={locked || drafts.saving || reloading}
                      onClick={reload}
                    >
                      Reload saved draft
                    </button>
                  ) : (
                    <Link
                      to={`/${draft?.resource}/${draft?.entityId ?? 'new'}/revisions/${drafts.saved.id}/edit`}
                    >
                      Open saved draft
                    </Link>
                  )}
                  {mode === 'revision' && drafts.dirty && (
                    <p>
                      Reloading the saved draft discards your unsaved changes.
                    </p>
                  )}
                </>
              )}
              {drafts.error && <ErrorPanel error={drafts.error} />}
              {drafts.reviewBase !== null && drafts.saved && (
                <div role="alert">
                  <p>
                    The public entry changed. Review it before proposing your
                    draft against the latest version. No fields will be merged
                    automatically.
                  </p>
                  <Link
                    target="_blank"
                    rel="noreferrer"
                    to={`/${draft?.resource}/${draft?.entityId}/revisions/${drafts.saved.id}/${drafts.reviewBase}`}
                  >
                    Review latest changes
                  </Link>
                  <button
                    type="button"
                    className={actions.secondary}
                    onClick={drafts.acknowledgeBase}
                  >
                    I reviewed the latest revision
                  </button>
                </div>
              )}
            </section>
          )}
          {error && <ErrorPanel error={error} />}
          {validationSummary &&
            (publicationStatus === 'invalid' ||
              Object.keys(form.formState.errors).length > 0) && (
              <p role="alert">{validationSummary}</p>
            )}
          {conflict && (
            <div role="alert" className={styles.conflict}>
              <p>
                {mode === 'edit'
                  ? 'The public entry changed since you opened it.'
                  : 'This revision changed since you loaded it.'}{' '}
                Reloading discards your unsaved changes.
              </p>
              <button
                className={actions.secondary}
                type="button"
                disabled={locked || reloading}
                onClick={reload}
              >
                {mode === 'edit'
                  ? 'Reload current entry'
                  : 'Reload current revision'}
              </button>
            </div>
          )}
          {signInAgainFor !== null && (
            <EditorSignInNotice userId={signInAgainFor} />
          )}
          <div className={actions.bottomRow}>
            {drafts.enabled && (
              <button
                type="button"
                className={actions.secondary}
                disabled={
                  locked ||
                  pending ||
                  drafts.saving ||
                  drafts.conflict ||
                  !drafts.dirty
                }
                onClick={() => {
                  void drafts.save();
                }}
              >
                Save draft
              </button>
            )}
            <button
              className={actions.primary}
              type="submit"
              disabled={
                locked ||
                Boolean(publicationRestriction) ||
                publicationStatus !== 'valid' ||
                pending ||
                drafts.saving ||
                drafts.conflict ||
                conflict ||
                (noChanges && !drafts.saved && !reverting)
              }
            >
              {drafts.saved ? 'Submit revision' : `${action} ${subject}`}
            </button>
          </div>
        </footer>
      </form>
      <DraftNavigationGuard shouldBlock={drafts.shouldBlock} />
    </FormProvider>
  );
}
