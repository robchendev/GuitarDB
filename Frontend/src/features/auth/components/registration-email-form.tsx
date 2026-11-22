import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { useRegistrationEmail } from '@/lib/auth';

import styles from './auth-form.module.css';

const schema = z.object({
  email: z.email('Enter a valid email address.').max(254),
});

export function RegistrationEmailForm({
  redirectUrl,
  googleUrl,
}: {
  redirectUrl: string;
  googleUrl?: string | undefined;
}) {
  const email = useRegistrationEmail();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });
  const submit = handleSubmit((values) =>
    email.mutate({ ...values, redirectUrl }),
  );

  return (
    <main className={styles.container} id="main-content">
      <form
        className={styles.form}
        onSubmit={(event) => void submit(event)}
        noValidate
        aria-busy={email.isPending}
      >
        <header className={styles.heading}>
          <Link to="/">GuitarDB</Link>
          <h1>Create account</h1>
        </header>
        <TextInput
          label="Email"
          type="email"
          autoComplete="email"
          required
          {...register('email')}
          error={errors.email?.message}
        />
        {email.isSuccess && (
          <p role="status">
            Check your inbox for a link to finish signing up. If you already
            have an account, sign in instead.
          </p>
        )}
        {email.isError && <ErrorPanel error={email.error} />}
        <div className={styles.footer}>
          <Link
            className={actions.ephemeral}
            to={`/signin?${new URLSearchParams({ redirectUrl })}`}
          >
            Sign in
          </Link>
          <button
            className={actions.primary}
            type="submit"
            disabled={email.isPending}
          >
            {email.isSuccess ? 'Send a new link' : 'Send verification link'}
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
