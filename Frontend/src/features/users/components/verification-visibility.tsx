import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';

import {
  getVerificationVisibilityQueryOptions,
  useSaveVerificationVisibility,
} from '../api/verification-visibility';
import {
  verificationVisibilitySchema,
  type VerificationVisibility as Visibility,
} from '../types/verifications';

import styles from './account-settings.module.css';

const options = [
  { name: 'guitar', label: 'Guitar' },
  { name: 'brand', label: 'Brand' },
  { name: 'luthier', label: 'Luthier' },
  { name: 'guitarist', label: 'Guitarist' },
] as const;

export function VerificationVisibility() {
  const query = useQuery(getVerificationVisibilityQueryOptions());
  if (query.isPending)
    return <p role="status">Loading verification settings...</p>;
  if (query.isError)
    return (
      <ErrorPanel
        error={query.error}
        retry={() => {
          void query.refetch();
        }}
      />
    );
  return (
    <VisibilityForm key={JSON.stringify(query.data)} visibility={query.data} />
  );
}

function VisibilityForm({ visibility }: { visibility: Visibility }) {
  const mutation = useSaveVerificationVisibility();
  const form = useForm<Visibility>({
    resolver: zodResolver(verificationVisibilitySchema),
    defaultValues: visibility,
  });
  return (
    <form
      className={styles.form}
      aria-busy={mutation.isPending}
      onSubmit={(event) => {
        void form.handleSubmit((input) =>
          mutation.mutate(input, {
            onSuccess: () => toast.success('Verification visibility saved.'),
          }),
        )(event);
      }}
    >
      <fieldset className={styles.visibility}>
        <legend>Show verifications for entities</legend>
        <p>
          Choose which verification types appear on your public profile. All
          types are hidden by default. This never publishes your proof or
          contact details.
        </p>
        {options.map((option) => (
          <label key={option.name}>
            <input
              type="checkbox"
              disabled={mutation.isPending}
              {...form.register(option.name)}
            />{' '}
            {option.label}
          </label>
        ))}
      </fieldset>
      {mutation.error && <ErrorPanel error={mutation.error} />}
      <button
        type="submit"
        className={actions.primary}
        disabled={mutation.isPending}
      >
        Save visibility
      </button>
    </form>
  );
}
