import type { FormEventHandler, Ref } from 'react';
import { useId } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextArea } from '@/components/ui/form/text-area';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';

import type { Mode, Values } from '../types/editor';

import styles from './guitar-form.module.css';

export type LuthierOption = { id: number; name: string };

export function GuitarFormView({
  mode,
  title,
  register,
  errors,
  lengths,
  onSubmit,
  searchButtonRef,
  lookup,
  submission,
}: {
  mode: Mode;
  title: string;
  register: UseFormRegister<Values>;
  errors: FieldErrors<Values>;
  lengths: { description: number; comment: number };
  onSubmit: FormEventHandler<HTMLFormElement>;
  searchButtonRef: Ref<HTMLButtonElement>;
  lookup: {
    selected: LuthierOption | null;
    onSearch: () => void;
    visible: boolean;
    pending: boolean;
    error: Error | null;
    results: readonly LuthierOption[] | undefined;
    onAssign: (luthier: LuthierOption) => void;
  };
  submission: {
    pending: boolean;
    disabled: boolean;
    error: Error | null;
    conflict: boolean;
    reloading: boolean;
    onReload: () => void;
  };
}) {
  const headingId = useId();
  return (
    <form
      className={styles.form}
      noValidate
      aria-busy={submission.pending}
      aria-labelledby={headingId}
      onSubmit={onSubmit}
    >
      <header className={styles.heading}>
        <h1 id={headingId}>{title}</h1>
        {mode !== 'create' && (
          <p>
            {mode === 'revision'
              ? "You can modify your guitar revision while it hasn't been committed, a moderator will review your changes and approve or reject it before the change is fully committed."
              : 'Upon submitting this edit, a moderator will review your changes and approve or reject it before the change is fully committed.'}
          </p>
        )}
      </header>
      <div className={styles.workspace}>
        <div className={styles.content}>
          <TextInput
            label="Name"
            required
            {...register('name')}
            error={errors.name?.message}
          />
          <div className={styles.field}>
            <TextArea
              label="Description"
              rows={8}
              {...register('description')}
              error={errors.description?.message}
            />
            <p className={styles.counter}>
              Description Length: {lengths.description}/2000
            </p>
          </div>
        </div>
        <div className={styles.review}>
          {mode !== 'create' && (
            <div className={`${styles.section} ${styles.lookup}`}>
              <TextInput
                label="Luthier"
                {...register('luthierSearch')}
                error={errors.luthierSearch?.message}
              />
              <div className={styles.lookupActions}>
                <div className={styles.selected}>
                  Selected luthier: {lookup.selected?.name ?? 'None'}
                </div>
                <button
                  ref={searchButtonRef}
                  type="button"
                  onClick={lookup.onSearch}
                >
                  Search Luthier
                </button>
              </div>
              {lookup.visible && (
                <div className={styles.results}>
                  {lookup.pending && <p role="status">Searching luthiers...</p>}
                  {lookup.error && <ErrorPanel error={lookup.error} />}
                  {lookup.results && !lookup.results.length && (
                    <p>No luthiers found.</p>
                  )}
                  {lookup.results?.map((luthier) => (
                    <div key={luthier.id} className={styles.result}>
                      <span>{luthier.name}</span>
                      <button
                        type="button"
                        aria-label={`Assign ${luthier.name}`}
                        onClick={() => lookup.onAssign(luthier)}
                      >
                        Assign
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className={`${styles.section} ${styles.field}`}>
            <TextArea
              label="Comment (briefly describe why this change is needed)"
              rows={4}
              required
              {...register('comment')}
              error={errors.comment?.message}
            />
            <p className={styles.counter}>
              Comment Length: {lengths.comment}/300
            </p>
          </div>
        </div>
      </div>
      <footer className={styles.footer}>
        {submission.error && <ErrorPanel error={submission.error} />}
        {submission.conflict && (
          <div role="alert" className={styles.conflict}>
            <p>
              This revision changed since you loaded it. Reload before editing
              again; this discards your unsaved changes.
            </p>
            <button
              type="button"
              disabled={submission.reloading}
              onClick={submission.onReload}
            >
              Reload current revision
            </button>
          </div>
        )}
        <div className={actions.bottomRow}>
          <button
            className={actions.primary}
            type="submit"
            disabled={submission.disabled}
          >
            {mode === 'create'
              ? 'Create guitar'
              : mode === 'edit'
                ? 'Edit guitar'
                : 'Edit guitar revision'}
          </button>
        </div>
      </footer>
    </form>
  );
}
