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
  googleUrl,
  signingInAgain = false,
  signedInAgain = false,
}: {
  mode: 'login' | 'register';
  redirectUrl: string;
  register: UseFormRegister<AuthValues>;
  errors: FieldErrors<AuthValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  pending: boolean;
  error: Error | null;
  googleUrl?: string | undefined;
  signingInAgain?: boolean;
  signedInAgain?: boolean;
}) {
  const registering = mode === 'register';
  const headingId = useId();
  if (signedInAgain)
    return (
      <main className={styles.container} id="main-content">
        <div className={styles.form}>
          <h1>Signed in</h1>
          <p role="status">Return to the original tab to save your changes.</p>
          <button
            type="button"
            className={actions.secondary}
            onClick={() => window.close()}
          >
            Close this tab
          </button>
        </div>
      </main>
    );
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
          {signingInAgain && <p>Use the account you were editing with.</p>}
        </header>
        {registering && (
          <TextInput
            label="Email"
            type="email"
            autoComplete="email"
            required
            {...register('email')}
            error={errors.email?.message}
          />
        )}
        <TextInput
          label="Username"
          autoComplete="username"
          required
          {...register('username')}
          error={errors.username?.message}
        />
        <TextInput
          label="Password"
          labelAction={
            !registering && (
              <Link className={styles.passwordRecovery} to="/forgot-password">
                Forgot password
              </Link>
            )
          }
          type="password"
          passwordRevealShortcut
          autoComplete={registering ? 'new-password' : 'current-password'}
          required
          {...register('password')}
          error={errors.password?.message}
        />
        {registering && (
          <TextInput
            label="Confirm Password"
            type="password"
            passwordRevealShortcut
            autoComplete="new-password"
            required
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
          />
        )}
        {error && <ErrorPanel error={error} />}
        <div className={styles.footer}>
          {!registering && !signingInAgain && (
            <Link
              className={actions.ephemeral}
              to={`/register?${new URLSearchParams({ redirectUrl })}`}
            >
              Create account
            </Link>
          )}
          {registering && (
            <Link
              className={actions.ephemeral}
              to={`/signin?${new URLSearchParams({ redirectUrl })}`}
            >
              Sign in
            </Link>
          )}
          <button className={actions.primary} type="submit" disabled={pending}>
            {registering ? 'Create account' : 'Sign in'}
          </button>
        </div>
        {googleUrl && (
          <a className={actions.secondary} href={googleUrl}>
            Sign in with Google
          </a>
        )}
      </form>
    </main>
  );
}
