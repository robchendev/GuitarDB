import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { TextInput } from './text-input';

it('clicking the field shell focuses the real input and submits the typed value', async () => {
  const submit = vi.fn();
  const user = userEvent.setup();
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget).get('username'));
      }}
    >
      <TextInput label="Username" name="username" />
      <button type="submit">Search</button>
    </form>,
  );
  const input = screen.getByRole('textbox', { name: 'Username' });
  const shell = input.parentElement;
  if (!shell) throw new Error('Text field shell is missing.');
  await user.click(shell);
  expect(input).toHaveFocus();
  await user.keyboard('Member-42{Enter}');
  expect(input).toHaveValue('Member-42');
  expect(submit).toHaveBeenCalledExactlyOnceWith('Member-42');
});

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

it('shell activation respects read-only and disabled fields', async () => {
  const user = userEvent.setup();
  const view = render(
    <TextInput label="Username" defaultValue="Preserved" readOnly />,
  );
  const input = screen.getByRole('textbox', { name: 'Username' });
  const shell = input.parentElement;
  if (!shell) throw new Error('Text field shell is missing.');
  await user.click(shell);
  expect(input).toHaveFocus();
  await user.keyboard('x');
  expect(input).toHaveValue('Preserved');
  view.rerender(
    <TextInput label="Username" defaultValue="Preserved" disabled />,
  );
  input.blur();
  await user.click(shell);
  expect(input).not.toHaveFocus();
  await user.keyboard('x');
  expect(input).toHaveValue('Preserved');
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
