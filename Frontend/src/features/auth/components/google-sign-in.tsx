import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import {
  useGoogleAccount,
  useRegistrationEmail,
  usernameSchema,
} from '@/lib/auth';

import styles from './auth-form.module.css';

const schema = z.object({ username: usernameSchema });

export function GoogleSignIn({
  redirectUrl,
  expectedUserId,
  verification,
}: {
  redirectUrl: string;
  expectedUserId: number | null;
  verification: string | null;
}) {
  const navigate = useNavigate();
  const account = useGoogleAccount(expectedUserId);
  const { mutate } = account;
  const mail = useRegistrationEmail();
  const started = useRef(false);
  const [needsUsername, setNeedsUsername] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(
    null,
  );
  const [signedInAgain, setSignedInAgain] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { username: '' },
  });
  const complete = useCallback(
    (username?: string) => {
      mutate(
        { username, verification: verification ?? undefined },
        {
          onSuccess: (data) => {
            if (data.user) {
              if (expectedUserId !== null) setSignedInAgain(true);
              else void navigate(redirectUrl, { replace: true });
            } else {
              setVerificationEmail(data.verificationEmail);
              setNeedsUsername(data.verificationEmail === null);
            }
          },
        },
      );
    },
    [mutate, verification, expectedUserId, navigate, redirectUrl],
  );
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    complete();
  }, [complete]);
  const submit = handleSubmit(({ username }) => complete(username));
  return (
    <main className={styles.container} id="main-content">
      {signedInAgain ? (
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
      ) : (
        <form
          className={styles.form}
          aria-busy={account.isPending || mail.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            if (needsUsername) void submit(event);
            else if (verificationEmail)
              mail.mutate({
                email: verificationEmail,
                google: true,
                redirectUrl,
              });
          }}
        >
          <header className={styles.heading}>
            <Link to="/">GuitarDB</Link>
            <h1>
              {needsUsername ? 'Choose a username' : 'Sign in with Google'}
            </h1>
          </header>
          {needsUsername && (
            <TextInput
              label="Username"
              autoComplete="username"
              required
              {...register('username')}
              error={errors.username?.message}
            />
          )}
          {verificationEmail && (
            <p>
              Verify your email address to finish signing up. Open the link on
              this browser.
            </p>
          )}
          {mail.isSuccess && (
            <p role="status">Check your inbox for the verification link.</p>
          )}
          {!needsUsername && !verificationEmail && !account.isError && (
            <p role="status">Signing in...</p>
          )}
          {account.isError && <ErrorPanel error={account.error} />}
          {mail.isError && <ErrorPanel error={mail.error} />}
          <div className={styles.footer}>
            <Link
              className={actions.ephemeral}
              to={`/signin?${new URLSearchParams({
                redirectUrl,
                ...(expectedUserId === null
                  ? {}
                  : { reauthenticate: String(expectedUserId) }),
              })}`}
            >
              Back to sign in
            </Link>
            {(needsUsername || verificationEmail) && (
              <button
                type="submit"
                className={actions.primary}
                disabled={account.isPending || mail.isPending}
              >
                {needsUsername ? 'Create account' : 'Send verification link'}
              </button>
            )}
          </div>
        </form>
      )}
    </main>
  );
}
