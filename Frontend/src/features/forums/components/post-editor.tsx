import { zodResolver } from '@hookform/resolvers/zod';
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
  onSubmit,
  onCancel,
}: {
  label: string;
  submitLabel: string;
  initialBody?: string;
  busy: boolean;
  onSubmit: (input: PostInput, reset: () => void) => void;
  onCancel?: () => void;
}) {
  const { handleSubmit, register, reset, formState } = useForm<PostInput>({
    resolver: zodResolver(postInputSchema),
    defaultValues: { body: initialBody },
  });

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
