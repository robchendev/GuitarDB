import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';

import { safeRedirect } from '@/config/paths';
import { useAccount } from '@/lib/auth';

import type { AuthValues } from '../types/credentials';
import { registerSchema, signInSchema } from '../types/credentials';

import { AuthFormView } from './auth-form-view';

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
    <AuthFormView
      mode={mode}
      redirectUrl={redirectUrl}
      register={register}
      errors={errors}
      pending={account.isPending}
      error={account.isError ? account.error : null}
      onSubmit={(event) => {
        void submit(event);
      }}
    />
  );
}
