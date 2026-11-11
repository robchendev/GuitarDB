import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ErrorPanel } from '../../components/feedback';
import { TextInput } from '../../components/text-input';
import { request } from '../../lib/api';
import {
  assertCurrentSession,
  getSession,
  setCurrentUser,
  userSchema,
} from '../auth/session';
import { useAuth } from '../auth/use-auth';
import { passwordSchema, usernameSchema } from '../auth/validation';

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
      assertCurrentSession(token);
      setCurrentUser(data);
    },
  });
}
function UsernameForm({ close }: { close: () => void }) {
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
function PasswordForm({ close }: { close: () => void }) {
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
      className="settings-form"
      noValidate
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
      <div>{mutation.isError && <ErrorPanel error={mutation.error} />}</div>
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
          aria-label={usernameOpen ? 'Cancel username edit' : 'Edit username'}
          aria-expanded={usernameOpen}
          onClick={() => setUsernameOpen(!usernameOpen)}
        >
          {usernameOpen ? 'Cancel' : 'Edit'}
        </button>
      </div>
      {usernameOpen && (
        <>
          <UsernameForm close={() => setUsernameOpen(false)} />
          <p>Username requirements:</p>
          <ul>
            <li>Between 3 and 20 characters long.</li>
            <li>Must only contain alphanumeric characters or hyphens (-).</li>
          </ul>
          <p>Keep in mind:</p>
          <ul>
            <li>Changing usernames have a cooldown of one week.</li>
            <li>
              Changing the casing of your username (eg. from 'john' to 'joHN')
              still activates the cooldown.
            </li>
            <li>
              Your old username will be available for other people to claim.
            </li>
            <li>You will not be able to login with your old username.</li>
          </ul>
        </>
      )}
      <div className="heading-edit">
        <h3>Password</h3>
        <button
          type="button"
          aria-label={passwordOpen ? 'Cancel password edit' : 'Edit password'}
          aria-expanded={passwordOpen}
          onClick={() => setPasswordOpen(!passwordOpen)}
        >
          {passwordOpen ? 'Cancel' : 'Edit'}
        </button>
      </div>
      {passwordOpen && <PasswordForm close={() => setPasswordOpen(false)} />}
    </>
  );
}
