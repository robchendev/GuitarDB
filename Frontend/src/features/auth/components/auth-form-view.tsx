import type { FormEventHandler } from 'react';
import { useId } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';

import type { AuthValues } from '../types/credentials';

import styles from './auth-form.module.css';

export function AuthFormView({
  mode,
  redirectUrl,
  register,
  errors,
  onSubmit,
  pending,
  error,
}: {
  mode: 'login' | 'register';
  redirectUrl: string;
  register: UseFormRegister<AuthValues>;
  errors: FieldErrors<AuthValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  pending: boolean;
  error: Error | null;
}) {
  const registering = mode === 'register';
  const headingId = useId();
  return (
    <main className={styles.container} id="main-content" tabIndex={-1}>
      <form
        className={styles.form}
        onSubmit={onSubmit}
        noValidate
        aria-busy={pending}
        aria-labelledby={headingId}
      >
        <header className={styles.heading}>
          <Link to="/">GuitarDB</Link>
          <h1 id={headingId}>{registering ? 'Create account' : 'Sign in'}</h1>
        </header>
        <TextInput
          label="Username"
          autoComplete="username"
          required
          {...register('username')}
          error={errors.username?.message}
        />
        <TextInput
          label="Password"
          type="password"
          autoComplete={registering ? 'new-password' : 'current-password'}
          required
          {...register('password')}
          error={errors.password?.message}
        />
        {registering && (
          <TextInput
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            required
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
          />
        )}
        {error && <ErrorPanel error={error} />}
        <div className={styles.footer}>
          {!registering && (
            <Link
              className={actions.ephemeral}
              to={`/register?${new URLSearchParams({ redirectUrl })}`}
            >
              Create account
            </Link>
          )}
          <button className={actions.primary} type="submit" disabled={pending}>
            {registering ? 'Create account' : 'Sign in'}
          </button>
        </div>
      </form>
    </main>
  );
}
