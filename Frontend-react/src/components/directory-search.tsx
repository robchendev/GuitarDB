import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { MdSearch, MdRestartAlt } from 'react-icons/md';
import { z } from 'zod';
import { TextInput } from './text-input';

type Props = {
  label: string;
  initial: string;
  maxLength: number;
  onSearch: (value: string) => void;
};
export function DirectorySearch({
  label,
  initial,
  maxLength,
  onSearch,
}: Props) {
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
  return (
    <form
      className="directory-search"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(({ query }) => onSearch(query))(event);
      }}
    >
      <TextInput
        label={label}
        {...register('query')}
        error={errors.query?.message}
      />
      <div className="search-buttons">
        <button type="submit">
          Search <MdSearch aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            reset({ query: '' });
            onSearch('');
          }}
        >
          Reset <MdRestartAlt aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
