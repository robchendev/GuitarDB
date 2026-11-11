import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { ErrorPanel } from '../../components/feedback';
import { TextInput } from '../../components/text-input';
import { safeRedirect } from '../../lib/config';
import { useAccount } from './use-auth';

const signInSchema = z.object({
  username: z.string().min(1, 'Please enter a username'),
  password: z.string().min(1, 'Please enter a password'),
  confirmPassword: z.string(),
});
const registerSchema = signInSchema
  .extend({
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be at most 20 characters')
      .regex(
        /^[a-zA-Z0-9-]+$/,
        'Username can only contain letters, numbers and hyphens (-)',
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(64, 'Password must be at most 64 characters'),
    confirmPassword: z.string().min(1, 'Please enter a confirm password'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match',
  });
type AuthValues = z.infer<typeof signInSchema>;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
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
    <main className="auth-container" id="main-content" tabIndex={-1}>
      <form
        className="auth-form"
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
        {registering && (
          <p className="field-hint">
            Use 8-64 characters, including uppercase and lowercase letters and a
            number.
          </p>
        )}
        {account.isError && <ErrorPanel error={account.error} />}
        <div className="bottom-row">
          <Link
            className="ephemeral"
            to={`${registering ? '/signin' : '/register'}?${new URLSearchParams({ redirectUrl })}`}
          >
            {registering ? 'Sign in' : 'Create account'}
          </Link>
          <button
            className="primary"
            type="submit"
            disabled={account.isPending}
          >
            {account.isPending
              ? 'Please wait...'
              : registering
                ? 'Create account'
                : 'Sign in'}
          </button>
        </div>
      </form>
      {!registering && (
        <footer className="auth-footer">
          <p>Help</p>
          <p>Privacy</p>
          <p>Terms</p>
        </footer>
      )}
    </main>
  );
}

export function SignInPage() {
  return <AuthPage mode="login" />;
}

export function RegisterPage() {
  return <AuthPage mode="register" />;
}
