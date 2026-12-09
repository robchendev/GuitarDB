import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import type { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { useResetPassword } from '@/lib/auth';
import { routeId } from '@/utils/pagination';

import { resetPasswordSchema } from '../types/credentials';

import styles from './auth-form.module.css';

export function ResetPasswordForm() {
  const headingId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const [link] = useState(() => {
    const fragment = new URLSearchParams(location.hash.slice(1));
    return {
      userId: routeId(fragment.get('userId') ?? undefined),
      token: fragment.get('token'),
    };
  });
  useEffect(() => {
    if (location.hash)
      void navigate(location.pathname + location.search, { replace: true });
  }, [location.hash, location.pathname, location.search, navigate]);
  const recovery = useResetPassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmNewPassword: '' },
  });
  const submit = handleSubmit((input) => {
    if (link.userId === null || !link.token) return;
    recovery.mutate(
      { ...input, userId: link.userId, token: link.token },
      { onSuccess: () => reset() },
    );
  });
  const hasLink = link.userId !== null && !!link.token;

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
            {recovery.isSuccess ? 'Password reset' : 'Reset password'}
          </h1>
        </header>
        {recovery.isSuccess ? (
          <p role="status">
            Your password has been changed. Sign in with your new password.
          </p>
        ) : !hasLink ? (
          <p role="alert">This reset link is incomplete. Request a new link.</p>
        ) : (
          <>
            <TextInput
              label="New password"
              type="password"
              passwordRevealShortcut
              autoComplete="new-password"
              required
              {...register('newPassword')}
              error={errors.newPassword?.message}
            />
            <TextInput
              label="Confirm new password"
              type="password"
              passwordRevealShortcut
              autoComplete="new-password"
              required
              {...register('confirmNewPassword')}
              error={errors.confirmNewPassword?.message}
            />
            {recovery.isError && <ErrorPanel error={recovery.error} />}
          </>
        )}
        <div className={styles.footer}>
          <Link
            className={actions.ephemeral}
            to={recovery.isSuccess ? '/signin' : '/forgot-password'}
          >
            {recovery.isSuccess ? 'Sign in' : 'Request a new link'}
          </Link>
          {hasLink && !recovery.isSuccess && (
            <button
              className={actions.primary}
              type="submit"
              disabled={recovery.isPending}
            >
              Reset password
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
