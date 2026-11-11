import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ErrorPanel } from '../../components/feedback';
import { TextInput } from '../../components/text-input';
import { request } from '../../lib/api';
import { notify } from '../../lib/notifications';
import { getSession, setCurrentUser, userSchema } from '../auth/session';
import { useAuth } from '../auth/use-auth';

type UsernameInput = { newUsername: string; password: string };
type PasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};
function useChangeAccount<T extends UsernameInput | PasswordInput>(
  action: 'change-username' | 'change-password',
) {
  return useMutation({
    mutationFn: async (input: T) => {
      const token = getSession().user?.token;
      const { data } = await request(`account/${action}`, userSchema, {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (!token || getSession().user?.token !== token)
        throw new Error(
          'Your session changed. Please sign in again before continuing.',
        );
      setCurrentUser(data);
    },
  });
}
function UsernameForm({ close }: { close: () => void }) {
  const { user } = useAuth();
  const schema = z.object({
    newUsername: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be at most 20 characters')
      .regex(
        /^[a-zA-Z0-9-]+$/,
        'Username can only contain letters, numbers and hyphens (-)',
      )
      .refine(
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
              notify('Username updated successfully');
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
      <button className="primary" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Updating...' : 'Change username'}
      </button>
    </form>
  );
}
function PasswordForm({ close }: { close: () => void }) {
  const schema = z
    .object({
      currentPassword: z.string().min(1, 'Please enter your current password'),
      newPassword: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .max(64, 'Password must be at most 64 characters'),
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
      className="settings-form"
      noValidate
      onSubmit={(event) => {
        void handleSubmit((values) =>
          mutation.mutate(values, {
            onSuccess: () => {
              reset();
              close();
              notify('Password updated successfully');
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
      <button className="primary" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Updating...' : 'Change password'}
      </button>
    </form>
  );
}
export function AccountSettings() {
  const [usernameOpen, setUsernameOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <>
      <h2>User Settings</h2>
      <div className="heading-edit">
        <h3>Username</h3>
        <button
          type="button"
          aria-expanded={usernameOpen}
          onClick={() => setUsernameOpen(!usernameOpen)}
        >
          {usernameOpen ? 'Cancel' : 'Edit username'}
        </button>
      </div>
      {usernameOpen && (
        <>
          <UsernameForm close={() => setUsernameOpen(false)} />
          <p>
            Use 3-20 letters, numbers or hyphens. Username changes have a
            one-week cooldown, including casing changes. Your old username
            becomes available to others and can no longer be used to sign in.
          </p>
        </>
      )}
      <div className="heading-edit">
        <h3>Password</h3>
        <button
          type="button"
          aria-expanded={passwordOpen}
          onClick={() => setPasswordOpen(!passwordOpen)}
        >
          {passwordOpen ? 'Cancel' : 'Edit password'}
        </button>
      </div>
      {passwordOpen && <PasswordForm close={() => setPasswordOpen(false)} />}
    </>
  );
}
