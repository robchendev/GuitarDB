import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useId } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import type { DefaultValues, FieldValues } from 'react-hook-form';
import type { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import type { EditorMode } from '@/types/entities';
import { ApiError } from '@/utils/errors';

import styles from './entity-form.module.css';

export function EntityForm<
  Input extends FieldValues,
  Output extends FieldValues = Input,
>({
  label,
  mode,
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
}: {
  label: string;
  mode: EditorMode;
  id: number | null;
  schema: z.ZodType<Output, Input>;
  defaultValues: DefaultValues<Input>;
  unchanged: (values: Input) => boolean;
  onSubmit: (values: Output) => void;
  pending: boolean;
  error: Error | null;
  reload: () => void;
  reloading: boolean;
  children: ReactNode;
}) {
  const headingId = useId();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const noChanges = useWatch({ control: form.control, compute: unchanged });
  const conflict = error instanceof ApiError && error.status === 409;
  const action = mode === 'create' ? 'Create' : 'Edit';
  const subject = `${label.toLowerCase()}${mode === 'revision' ? ' revision' : ''}`;
  const title =
    mode === 'create'
      ? `${action} ${subject}`
      : mode === 'edit'
        ? `Edit ${label} (ID: ${id})`
        : `Edit ${label} Revision (Revision ID: ${id})`;
  return (
    <FormProvider {...form}>
      <form
        className={styles.form}
        noValidate
        aria-busy={pending}
        aria-labelledby={headingId}
        onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
      >
        <header className={styles.heading}>
          <h1 id={headingId}>{title}</h1>
          {mode !== 'create' && (
            <p>
              A moderator will approve or reject your changes before they are
              committed.
            </p>
          )}
        </header>
        {children}
        <footer className={styles.footer}>
          {error && <ErrorPanel error={error} />}
          {conflict && (
            <div role="alert" className={styles.conflict}>
              <p>
                This revision changed since you loaded it. Reload before editing
                again; this discards your unsaved changes.
              </p>
              <button
                className={actions.secondary}
                type="button"
                disabled={reloading}
                onClick={reload}
              >
                Reload current revision
              </button>
            </div>
          )}
          <div className={actions.bottomRow}>
            <button
              className={actions.primary}
              type="submit"
              disabled={pending || conflict || noChanges}
            >
              {action} {subject}
            </button>
          </div>
        </footer>
      </form>
    </FormProvider>
  );
}
