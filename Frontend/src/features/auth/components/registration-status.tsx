import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useRegistrationVerification } from '@/lib/auth';

import styles from './auth-form.module.css';

export function RegistrationStatus({
  verification,
  redirectUrl,
  onRestart,
}: {
  verification: string | null;
  redirectUrl: string;
  onRestart: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const navigate = useNavigate();
  const signup = useRegistrationVerification();
  const { mutate } = signup;
  const started = useRef(false);
  useEffect(() => {
    if (!verification || started.current) return;
    started.current = true;
    mutate(
      { verification },
      {
        onSuccess: () => void navigate(redirectUrl, { replace: true }),
      },
    );
  }, [verification, mutate, navigate, redirectUrl]);
  const query = new URLSearchParams({ redirectUrl });

  return (
    <main id="main-content" className={styles.container}>
      <div className={styles.form} aria-busy={signup.isPending}>
        <header className={styles.heading}>
          <Link to="/">GuitarDB</Link>
          <h1 ref={heading} tabIndex={-1}>
            {verification ? 'Verify your email' : 'Check your email'}
          </h1>
        </header>
        {verification ? (
          !signup.isError && <p role="status">Verifying your email...</p>
        ) : (
          <p>
            If this address is eligible, you&apos;ll receive an email with the
            next step. For a new account, open the verification link in this
            browser.
          </p>
        )}
        {signup.isError && <ErrorPanel error={signup.error} />}
        <div className={styles.footer}>
          <Link
            className={actions.ephemeral}
            to={`/register?${query}`}
            onClick={onRestart}
          >
            Back to signup
          </Link>
          {!verification && (
            <Link className={actions.secondary} to={`/signin?${query}`}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
