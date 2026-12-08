import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { MdRestartAlt, MdSearch } from 'react-icons/md';
import { z } from 'zod';

import { TextInput } from './text-input';
import styles from './directory-search.module.css';

type Props = {
  label: string;
  initial: string;
  maxLength: number;
  onSearch: (value: string) => void;
  onReset?: () => void;
  inline?: boolean;
  variant?: 'default' | 'directory';
};

export function DirectorySearch({
  label,
  initial,
  maxLength,
  onSearch,
  onReset = () => onSearch(''),
  inline = false,
  variant = 'default',
}: Props) {
  const inputId = useId();
  const grouped = inline || variant === 'directory';
  const schema = z.object({
    query: z
      .string()
      .max(maxLength, `${label} must be at most ${maxLength} characters.`),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { query: initial },
  });
  const input = (
    <TextInput
      id={inputId}
      label={grouped ? '' : label}
      placeholder={inline ? '' : label}
      autoComplete="off"
      {...register('query')}
      error={errors.query?.message}
    />
  );
  const buttons = (
    <div className={styles.searchButtons}>
      <button type="submit">
        Search {inline && <MdSearch aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={() => {
          reset({ query: '' });
          onReset();
        }}
      >
        Reset {inline && <MdRestartAlt aria-hidden="true" />}
      </button>
    </div>
  );
  return (
    <form
      className={`${styles.directorySearch}${inline ? ` ${styles.inline}` : ''}${variant === 'directory' ? ` ${styles.directory}` : ''}`}
      noValidate
      onSubmit={(event) => {
        void handleSubmit(({ query }) => onSearch(query))(event);
      }}
    >
      {grouped ? (
        <>
          <label htmlFor={inputId}>{label}</label>
          <div className={styles.searchBar}>
            {input}
            {buttons}
          </div>
        </>
      ) : (
        <>
          {input}
          {buttons}
        </>
      )}
    </form>
  );
}
