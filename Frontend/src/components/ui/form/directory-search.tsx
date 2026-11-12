import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { MdRestartAlt, MdSearch } from 'react-icons/md';
import { z } from 'zod';

import { TextInput } from './text-input';

type Props = {
  label: string;
  initial: string;
  maxLength: number;
  onSearch: (value: string) => void;
  inline?: boolean;
};

export function DirectorySearch({
  label,
  initial,
  maxLength,
  onSearch,
  inline = false,
}: Props) {
  const inputId = useId();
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
      label={inline ? '' : label}
      placeholder={inline ? '' : label}
      {...register('query')}
      error={errors.query?.message}
    />
  );
  const buttons = (
    <div className="search-buttons">
      <button type="submit">
        Search {inline && <MdSearch aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={() => {
          reset({ query: '' });
          onSearch('');
        }}
      >
        Reset {inline && <MdRestartAlt aria-hidden="true" />}
      </button>
    </div>
  );
  return (
    <form
      className={`directory-search${inline ? ' inline' : ''}`}
      noValidate
      onSubmit={(event) => {
        void handleSubmit(({ query }) => onSearch(query))(event);
      }}
    >
      {inline ? (
        <>
          <label htmlFor={inputId}>{label}</label>
          <div className="search-bar">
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
