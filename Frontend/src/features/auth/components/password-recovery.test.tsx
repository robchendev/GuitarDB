import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { getSession } from '@/stores/session';
import { deferred, json, requestBody, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { AuthForm } from './auth-form';
import { ForgotPasswordForm } from './forgot-password-form';
import { ResetPasswordForm } from './reset-password-form';

describe('password recovery', () => {
  it('opens Forgot password from sign-in, validates email, and gives generic confirmation', async () => {
    const user = userEvent.setup();
    const pending = deferred<Response>();
    vi.mocked(fetch).mockReturnValueOnce(pending.promise);
    renderRoute(<AuthForm mode="login" />, '/signin', '/signin', [
      { path: '/forgot-password', element: <ForgotPasswordForm /> },
    ]);
    await user.click(screen.getByRole('link', { name: 'Forgot password' }));
    await user.click(screen.getByRole('button', { name: 'Send instructions' }));
    expect(
      await screen.findByText('Enter a valid email address.'),
    ).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Email'), 'owner@example.test');
    const submit = screen.getByRole('button', { name: 'Send instructions' });
    await user.click(submit);
    expect(submit).toBeDisabled();
    await user.click(submit);
    expect(fetch).toHaveBeenCalledTimes(1);
    const call = vi.mocked(fetch).mock.calls[0];
    expect(new URL(requestUrl(call?.[0])).pathname).toBe(
      '/api/account/forgot-password',
    );
    expect(requestBody(call?.[1])).toEqual({ email: 'owner@example.test' });
    expect(new Headers(call?.[1]?.headers).has('Authorization')).toBe(false);
    pending.resolve(json(true, 202));
    expect(
      await screen.findByRole('heading', { name: 'Check your email' }),
    ).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      "If an account has this verified email address, we'll send sign-in instructions.",
    );
    expect(getSession().user).toBeNull();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/signin',
    );
  });

  it('shows delivery-request errors and preserves the email for retry', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(json('Account email is not configured.', 503))
      .mockResolvedValueOnce(json(true, 202));
    renderRoute(<ForgotPasswordForm />, '/forgot-password', '/forgot-password');
    await user.type(screen.getByLabelText('Email'), 'owner@example.test');
    await user.click(screen.getByRole('button', { name: 'Send instructions' }));
    expect(
      await screen.findByText(
        'Error: Something went wrong on the server. Please try again.',
      ),
    ).toBeVisible();
    expect(screen.getByLabelText('Email')).toHaveValue('owner@example.test');
    await user.click(screen.getByRole('button', { name: 'Send instructions' }));
    expect(
      await screen.findByRole('heading', { name: 'Check your email' }),
    ).toBeVisible();
  });

  it('keeps the reset token in memory, requires matching passwords, and does not sign in after reset', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        json('This reset link is invalid or expired. Request a new link.', 400),
      )
      .mockResolvedValueOnce(json(true));
    const { router } = renderRoute(
      <ResetPasswordForm />,
      '/reset-password#userId=12&token=private%2Btoken%2F%3D',
      '/reset-password',
      [{ path: '/signin', element: <h1>Sign in</h1> }],
    );
    await waitFor(() => expect(router.state.location.hash).toBe(''));
    expect(fetch).not.toHaveBeenCalled();
    await user.type(
      screen.getByLabelText('New password'),
      'Replacement-password-42',
    );
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'Different-password-42',
    );
    await user.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(await screen.findByText('Passwords must match')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText('Confirm new password'));
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'Replacement-password-42',
    );
    await user.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(
      await screen.findByText(
        'Error: This reset link is invalid or expired. Request a new link.',
      ),
    ).toBeVisible();
    expect(screen.getByLabelText('New password')).toHaveValue(
      'Replacement-password-42',
    );
    expect(
      screen.getByRole('link', { name: 'Request a new link' }),
    ).toHaveAttribute('href', '/forgot-password');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(
      await screen.findByRole('heading', { name: 'Password reset' }),
    ).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sign in with your new password.',
    );
    expect(getSession().user).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const call of vi.mocked(fetch).mock.calls) {
      expect(new URL(requestUrl(call[0])).pathname).toBe(
        '/api/account/reset-password',
      );
      expect(requestBody(call[1])).toEqual({
        userId: 12,
        token: 'private+token/=',
        newPassword: 'Replacement-password-42',
        confirmNewPassword: 'Replacement-password-42',
      });
      expect(new Headers(call[1]?.headers).has('Authorization')).toBe(false);
    }
    await user.click(screen.getByRole('link', { name: 'Sign in' }));
    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
  });

  it.each([
    '/reset-password',
    '/reset-password#userId=invalid&token=private',
    '/reset-password#userId=12',
  ])(
    'offers a new link instead of submitting an incomplete link: %s',
    async (url) => {
      renderRoute(<ResetPasswordForm />, url, '/reset-password');
      expect(
        await screen.findByText(
          'This reset link is incomplete. Request a new link.',
        ),
      ).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Reset password' }),
      ).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Request a new link' }),
      ).toHaveAttribute('href', '/forgot-password');
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
