import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { TextInput } from './text-input';

it('native typing and blur preserve the entered value and submit through the form', async () => {
  const submit = vi.fn();
  const blur = vi.fn();
  const user = userEvent.setup();
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget).get('username'));
      }}
    >
      <TextInput label="Username" name="username" onBlur={blur} />
      <p>Outside the field</p>
      <button type="submit">Search</button>
    </form>,
  );
  const input = screen.getByRole('textbox', { name: 'Username' });
  await user.click(input);
  expect(input).toHaveFocus();
  await user.keyboard('Member-42');
  await user.click(screen.getByText('Outside the field'));
  expect(input).not.toHaveFocus();
  expect(blur).toHaveBeenCalledOnce();
  await user.keyboard('Outside');
  expect(input).toHaveValue('Member-42');
  await user.click(input);
  await user.keyboard('{Enter}');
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

it('native activation respects read-only and disabled fields', async () => {
  const user = userEvent.setup();
  const view = render(
    <TextInput label="Username" defaultValue="Preserved" readOnly />,
  );
  const input = screen.getByRole('textbox', { name: 'Username' });
  await user.click(input);
  expect(input).toHaveFocus();
  await user.keyboard('x');
  expect(input).toHaveValue('Preserved');
  view.rerender(
    <TextInput label="Username" defaultValue="Preserved" disabled />,
  );
  input.blur();
  await user.click(input);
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
