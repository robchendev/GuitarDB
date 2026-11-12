import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { safeRedirect } from '@/config/paths';
import { passwordSchema, useAccount, usernameSchema } from '@/lib/auth';

import styles from './auth-form.module.css';

const signInSchema = z.object({
  username: z.string().min(1, 'Please enter a username'),
  password: z.string().min(1, 'Please enter a password'),
  confirmPassword: z.string(),
});

const registerSchema = signInSchema
  .extend({
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please enter a confirm password'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match',
  });

type AuthValues = z.infer<typeof signInSchema>;

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register';
  const [params] = useSearchParams();
  const redirectUrl = safeRedirect(params.get('redirectUrl'));
  const navigate = useNavigate();
  const account = useAccount(mode);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(registering ? registerSchema : signInSchema),
    defaultValues: { username: '', password: '', confirmPassword: '' },
  });
  const submit = handleSubmit(({ username, password, confirmPassword }) => {
    account.mutate(
      registering
        ? { username, password, confirmPassword }
        : { username, password },
      {
        onSuccess: () => {
          void navigate(redirectUrl, { replace: true });
        },
      },
    );
  });
  return (
    <main className={styles.container} id="main-content" tabIndex={-1}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
        aria-busy={account.isPending}
      >
        <div>
          <h1>
            <Link to="/">GuitarDB</Link>
          </h1>
          <h2>{registering ? 'Create account' : 'Sign in'}</h2>
        </div>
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
        <div>{account.isError && <ErrorPanel error={account.error} />}</div>
        <div className={actions.bottomRow}>
          {!registering && (
            <Link
              className={actions.ephemeral}
              to={`/register?${new URLSearchParams({ redirectUrl })}`}
            >
              Create account
            </Link>
          )}
          <button
            className={actions.primary}
            type="submit"
            disabled={account.isPending}
          >
            {registering ? 'Create account' : 'Sign in'}
          </button>
        </div>
      </form>
      {!registering && (
        <footer className={styles.footer}>
          <p>Help</p>
          <p>Privacy</p>
          <p>Terms</p>
        </footer>
      )}
    </main>
  );
}
