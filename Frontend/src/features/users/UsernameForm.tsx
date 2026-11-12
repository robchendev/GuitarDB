import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { ErrorPanel } from '../../components/ErrorPanel';
import { TextInput } from '../../components/TextInput';
import { useAuth } from '../auth/useAuth';
import { usernameSchema } from '../auth/validation';
import type { UsernameInput } from './useChangeAccount';
import { useChangeAccount } from './useChangeAccount';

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
      className="settings-form"
      noValidate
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
      <div>{mutation.isError && <ErrorPanel error={mutation.error} />}</div>
      <button className="primary" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Updating...' : 'Change username'}
      </button>
    </form>
  );
}
