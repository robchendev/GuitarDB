import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import actions from '@/components/ui/actions.module.css';
import { TextArea } from '@/components/ui/form/text-area';

import {
  bodyLimit,
  postInputSchema,
  type PostInput,
} from '../types/discussion';

import styles from './forums.module.css';

export function PostEditor({
  label,
  submitLabel,
  initialBody = '',
  busy,
  focus = false,
  focusKey,
  hint,
  onSubmit,
  onCancel,
}: {
  label: string;
  submitLabel: string;
  initialBody?: string;
  busy: boolean;
  focus?: boolean;
  focusKey?: number | undefined;
  hint?: string | undefined;
  onSubmit: (input: PostInput, reset: () => void) => void;
  onCancel?: () => void;
}) {
  const { handleSubmit, register, reset, formState, setFocus } =
    useForm<PostInput>({
      resolver: zodResolver(postInputSchema),
      defaultValues: { body: initialBody },
    });
  useEffect(() => {
    if (focus) setFocus('body');
  }, [focus, focusKey, setFocus]);

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        void handleSubmit((input) => onSubmit(input, () => reset()))(event);
      }}
      noValidate
    >
      <TextArea
        {...register('body')}
        label={label}
        hint={hint}
        maxLength={bodyLimit}
        rows={5}
        required
        readOnly={busy}
        error={formState.errors.body?.message}
      />
      <div className={styles.actions}>
        <button className={actions.primary} type="submit" disabled={busy}>
          {submitLabel}
        </button>
        {onCancel && (
          <button
            className={actions.secondary}
            type="button"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
