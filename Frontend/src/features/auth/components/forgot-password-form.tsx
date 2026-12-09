import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import type { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { useForgotPassword } from '@/lib/auth';

import { forgotPasswordSchema } from '../types/credentials';

import styles from './auth-form.module.css';

export function ForgotPasswordForm() {
  const headingId = useId();
  const recovery = useForgotPassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const submit = handleSubmit((input) =>
    recovery.mutate(input, { onSuccess: () => reset() }),
  );

  return (
    <main id="main-content" className={styles.container}>
      <form
        className={styles.form}
        aria-labelledby={headingId}
        aria-busy={recovery.isPending}
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <header className={styles.heading}>
          <Link to="/">GuitarDB</Link>
          <h1 id={headingId}>
            {recovery.isSuccess ? 'Check your email' : 'Forgot password'}
          </h1>
        </header>
        {recovery.isSuccess ? (
          <p role="status">
            If an account has this verified email address, we&apos;ll send
            sign-in instructions. If you recently requested help, check your
            inbox or try again in 30 minutes.
          </p>
        ) : (
          <>
            <p>Enter your account&apos;s email address to get sign-in help.</p>
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              required
              {...register('email')}
              error={errors.email?.message}
            />
            {recovery.isError && <ErrorPanel error={recovery.error} />}
          </>
        )}
        <div className={styles.footer}>
          <Link className={actions.ephemeral} to="/signin">
            Sign in
          </Link>
          {!recovery.isSuccess && (
            <button
              className={actions.primary}
              type="submit"
              disabled={recovery.isPending}
            >
              Send instructions
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
