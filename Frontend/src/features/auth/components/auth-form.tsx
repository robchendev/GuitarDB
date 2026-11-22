import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { safeRedirect } from '@/config/paths';
import { googleSignInUrl, useLogin, useRegister } from '@/lib/auth';
import { routeId } from '@/utils/pagination';

import type { AuthValues } from '../types/credentials';
import { registerSchema, signInSchema } from '../types/credentials';

import { AuthFormView } from './auth-form-view';
import { GoogleSignIn } from './google-sign-in';
import { RegistrationStatus } from './registration-status';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register';
  const [params] = useSearchParams();
  const expectedUserId = registering
    ? null
    : routeId(params.get('reauthenticate') ?? undefined);
  const redirectUrl = safeRedirect(params.get('redirectUrl'));
  const verification = new URLSearchParams(useLocation().hash.slice(1)).get(
    'verify',
  );
  const google = params.get('google');
  const googleUrl = googleSignInUrl(redirectUrl, expectedUserId);
  const navigate = useNavigate();
  const account = useLogin(expectedUserId);
  const registration = useRegister();
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  const [signedInAgain, setSignedInAgain] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(registering ? registerSchema : signInSchema),
    defaultValues: {
      email: '',
      username: '',
      password: '',
      confirmPassword: '',
    },
  });
  const submit = handleSubmit(
    ({ email, username, password, confirmPassword }) => {
      if (registering) {
        registration.mutate(
          { email, username, password, confirmPassword, redirectUrl },
          {
            onSuccess: () => {
              reset();
              registration.reset();
              setAwaitingVerification(true);
            },
          },
        );
        return;
      }
      account.mutate(
        { username, password },
        {
          onSuccess: () => {
            if (expectedUserId !== null) setSignedInAgain(true);
            else void navigate(redirectUrl, { replace: true });
          },
        },
      );
    },
  );
  if (google === 'complete' && !registering)
    return (
      <GoogleSignIn
        key={verification ?? ''}
        redirectUrl={redirectUrl}
        expectedUserId={expectedUserId}
        verification={verification}
      />
    );
  if (registering && (awaitingVerification || verification))
    return (
      <RegistrationStatus
        key={verification ?? 'sent'}
        verification={verification}
        redirectUrl={redirectUrl}
        onRestart={() => setAwaitingVerification(false)}
      />
    );

  const submission = registering ? registration : account;
  return (
    <AuthFormView
      mode={mode}
      signingInAgain={expectedUserId !== null}
      signedInAgain={signedInAgain}
      redirectUrl={redirectUrl}
      register={register}
      errors={errors}
      pending={submission.isPending}
      error={
        submission.isError
          ? submission.error
          : google === 'failed'
            ? new Error('Google sign-in did not finish. Try again.')
            : null
      }
      googleUrl={googleUrl}
      onSubmit={(event) => {
        void submit(event);
      }}
    />
  );
}
