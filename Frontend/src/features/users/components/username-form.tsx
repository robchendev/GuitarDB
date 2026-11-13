import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { useAuth, usernameSchema } from '@/lib/auth';

import { useChangeAccount } from '../api/change-account';
import type { UsernameInput } from '../types/account';

import styles from './account-settings.module.css';

export function UsernameForm({ close }: { close: () => void }) {
  const { user } = useAuth();
  const schema = z.object({
    newUsername: usernameSchema.refine(
      (value) => value !== user?.username,
      'New username must be different than your current username',
    ),
    password: z.string().min(1, 'Please enter your password'),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UsernameInput>({
    resolver: zodResolver(schema),
    defaultValues: { newUsername: '', password: '' },
  });
  const mutation = useChangeAccount<UsernameInput>('change-username');
  return (
    <form
      className={styles.form}
      noValidate
      aria-busy={mutation.isPending}
      onSubmit={(event) => {
        void handleSubmit((values) =>
          mutation.mutate(values, {
            onSuccess: () => {
              reset();
              close();
              toast.success('Username updated successfully');
            },
          }),
        )(event);
      }}
    >
      <TextInput
        label="New Username"
        autoComplete="username"
        required
        {...register('newUsername')}
        error={errors.newUsername?.message}
      />
      <TextInput
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        {...register('password')}
        error={errors.password?.message}
      />
      {mutation.isError && <ErrorPanel error={mutation.error} />}
      <button
        className={actions.primary}
        type="submit"
        disabled={mutation.isPending}
      >
        {mutation.isPending ? 'Updating...' : 'Change username'}
      </button>
    </form>
  );
}
