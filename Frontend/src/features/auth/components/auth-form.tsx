import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';

import { safeRedirect } from '@/config/paths';
import { useAccount } from '@/lib/auth';
import { routeId } from '@/utils/pagination';

import type { AuthValues } from '../types/credentials';
import { registerSchema, signInSchema } from '../types/credentials';

import { AuthFormView } from './auth-form-view';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register';
  const [params] = useSearchParams();
  const expectedUserId = registering
    ? null
    : routeId(params.get('reauthenticate') ?? undefined);
  const redirectUrl = safeRedirect(params.get('redirectUrl'));
  const navigate = useNavigate();
  const account = useAccount(mode, expectedUserId);
  const [signedInAgain, setSignedInAgain] = useState(false);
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
          if (expectedUserId !== null) setSignedInAgain(true);
          else void navigate(redirectUrl, { replace: true });
        },
      },
    );
  });
  return (
    <AuthFormView
      mode={mode}
      signingInAgain={expectedUserId !== null}
      signedInAgain={signedInAgain}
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
