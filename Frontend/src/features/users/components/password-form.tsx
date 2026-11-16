import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { passwordSchema } from '@/lib/auth';

import { useChangeAccount } from '../api/change-account';
import type { PasswordInput } from '../types/account';

import styles from './account-settings.module.css';

export function PasswordForm({ close }: { close: () => void }) {
  const schema = z
    .object({
      currentPassword: z.string().min(1, 'Please enter your current password'),
      newPassword: passwordSchema,
      confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
    })
    .refine((value) => value.currentPassword !== value.newPassword, {
      path: ['newPassword'],
      message: 'New password must be different than your current password',
    })
    .refine((value) => value.newPassword === value.confirmNewPassword, {
      path: ['confirmNewPassword'],
      message: 'Passwords must match',
    });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });
  const mutation = useChangeAccount<PasswordInput>('change-password');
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
              toast.success('Password updated successfully');
            },
          }),
        )(event);
      }}
    >
      <TextInput
        label="Current password"
        type="password"
        autoComplete="current-password"
        required
        {...register('currentPassword')}
        error={errors.currentPassword?.message}
      />
      <TextInput
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        {...register('newPassword')}
        error={errors.newPassword?.message}
      />
      <TextInput
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        {...register('confirmNewPassword')}
        error={errors.confirmNewPassword?.message}
      />
      {mutation.isError && <ErrorPanel error={mutation.error} />}
      <button
        className={actions.primary}
        type="submit"
        disabled={mutation.isPending}
      >
        {mutation.isPending ? 'Updating...' : 'Change password'}
      </button>
    </form>
  );
}
