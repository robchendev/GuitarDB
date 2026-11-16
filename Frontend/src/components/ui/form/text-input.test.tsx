import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { TextInput } from './text-input';

it('password visibility preserves the value and never submits the surrounding form', async () => {
  const submit = vi.fn();
  const user = userEvent.setup();
  render(
    <form onSubmit={submit}>
      <TextInput
        label="Password"
        type="password"
        defaultValue="Entered-password-42"
      />
    </form>,
  );
  const password = screen.getByLabelText('Password');
  await user.click(screen.getByRole('button', { name: 'Show password' }));
  expect(password).toHaveAttribute('type', 'text');
  expect(password).toHaveValue('Entered-password-42');
  expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.getByRole('button', { name: 'Hide password' })).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(password).toHaveAttribute('type', 'password');
  expect(password).toHaveValue('Entered-password-42');
  expect(submit).not.toHaveBeenCalled();
});

it('field errors remain associated with the labelled control', () => {
  render(<TextInput label="Username" error="Username is not available" />);
  const input = screen.getByRole('textbox', { name: 'Username' });
  expect(input).toHaveAccessibleDescription('Username is not available');
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Username is not available',
  );
});
