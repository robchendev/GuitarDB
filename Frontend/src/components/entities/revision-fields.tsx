import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { TextArea } from '@/components/ui/form/text-area';
import { TextInput } from '@/components/ui/form/text-input';
import type {
  RevisionContentValues,
  RevisionFieldLabels,
} from '@/types/revisions';

import styles from './entity-form.module.css';

export function RevisionFields({
  labels,
  hints,
  children,
}: {
  labels: RevisionFieldLabels;
  hints?: Record<keyof RevisionFieldLabels, string>;
  children?: ReactNode;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<RevisionContentValues>();
  const [description, comment] = useWatch({
    control,
    name: ['description', 'comment'],
  });
  return (
    <>
      <TextInput
        label={labels.name}
        hint={hints?.name}
        required
        {...register('name')}
        error={errors.name?.message}
      />
      <div className={`${styles.field} ${styles.description}`}>
        <TextArea
          label={labels.description}
          hint={hints?.description}
          rows={8}
          {...register('description')}
          error={errors.description?.message}
        />
        <p className={styles.counter}>{description?.length ?? 0}/2000</p>
      </div>
      {children}
      <div className={styles.field}>
        <TextArea
          label={labels.comment}
          hint={hints?.comment}
          rows={4}
          required
          {...register('comment')}
          error={errors.comment?.message}
        />
        <p className={styles.counter}>{comment?.length ?? 0}/300</p>
      </div>
    </>
  );
}
