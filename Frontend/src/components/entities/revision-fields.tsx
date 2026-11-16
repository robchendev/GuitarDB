import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { TextArea } from '@/components/ui/form/text-area';
import { TextInput } from '@/components/ui/form/text-input';
import type { RevisionContentValues } from '@/types/revisions';

import styles from './entity-form.module.css';

export function RevisionFields({ children }: { children?: ReactNode }) {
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
        label="Name"
        required
        {...register('name')}
        error={errors.name?.message}
      />
      <div className={`${styles.field} ${styles.description}`}>
        <TextArea
          label="Description"
          rows={8}
          {...register('description')}
          error={errors.description?.message}
        />
        <p className={styles.counter}>{description?.length ?? 0}/2000</p>
      </div>
      {children}
      <div className={styles.field}>
        <TextArea
          label="Comment (briefly describe why this change is needed)"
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
