import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';

import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import { TextInput } from '@/components/ui/form/text-input';

import { queueFilterSchema, type QueueFilters } from '../types/filters';

import styles from './moderation-filters.module.css';

export function ModerationFilters({
  initial,
  apply,
}: {
  initial: QueueFilters;
  apply: (filters: QueueFilters) => void;
}) {
  const typeId = useId();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(queueFilterSchema),
    defaultValues: initial,
  });
  return (
    <form
      className={styles.filters}
      noValidate
      onSubmit={(event) => {
        void handleSubmit(apply)(event);
      }}
    >
      <div className={`${field.control} ${styles.type}`}>
        <label htmlFor={typeId}>Type</label>
        <select id={typeId} className={field.input} {...register('entityType')}>
          {queueFilterSchema.shape.entityType.options.map((type) => (
            <option key={type} value={type}>
              {type || 'All types'}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.name}>
        <TextInput
          label="Entry name"
          maxLength={100}
          {...register('name')}
          error={errors.name?.message}
        />
      </div>
      <div className={actions.bottomRow}>
        <button type="submit" className={actions.secondary}>
          Search
        </button>
        <button
          type="button"
          className={actions.secondary}
          onClick={() => {
            const cleared = { entityType: '', name: '' } as const;
            reset(cleared);
            apply(cleared);
          }}
        >
          Reset
        </button>
      </div>
    </form>
  );
}
