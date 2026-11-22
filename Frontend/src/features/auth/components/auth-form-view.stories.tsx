import { zodResolver } from '@hookform/resolvers/zod';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { MemoryRouter } from 'react-router';

import type { AuthValues } from '../types/credentials';
import { registerSchema, signInSchema } from '../types/credentials';

import { AuthFormView } from './auth-form-view';

type Props = {
  mode: 'login' | 'register';
  state: 'ready' | 'validation' | 'pending' | 'error';
};

export function AuthPreview({ mode, state }: Props) {
  const [validated, setValidated] = useState(false);
  const [destination, setDestination] = useState('');
  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(mode === 'register' ? registerSchema : signInSchema),
    defaultValues:
      state === 'error'
        ? {
            email: mode === 'register' ? 'guitar-contributor@example.test' : '',
            username: 'guitar-contributor',
            password: 'Preview-password-42',
            confirmPassword: mode === 'register' ? 'Preview-password-42' : '',
          }
        : { email: '', username: '', password: '', confirmPassword: '' },
  });
  useEffect(() => {
    if (state === 'validation') void trigger();
  }, [state, trigger]);
  return (
    <MemoryRouter>
      <div
        onClickCapture={(event) => {
          const anchor =
            event.target instanceof Element ? event.target.closest('a') : null;
          if (anchor) {
            event.preventDefault();
            setDestination(anchor.getAttribute('href') ?? '');
          }
        }}
      >
        <AuthFormView
          mode={mode}
          redirectUrl="/guitars"
          register={register}
          errors={errors}
          onSubmit={(event) => {
            void handleSubmit(() => setValidated(true))(event);
          }}
          pending={state === 'pending'}
          error={
            state === 'error'
              ? new Error(
                  mode === 'register'
                    ? "Username 'guitar-contributor' is not available"
                    : 'Invalid username or password',
                )
              : null
          }
        />
        {validated && <output aria-live="polite">Validation passed.</output>}
        {destination && (
          <output aria-live="polite">Navigate: {destination}</output>
        )}
      </div>
    </MemoryRouter>
  );
}

const meta = {
  excludeStories: ['AuthPreview'],
  title: 'Account/Sign In and Registration',
  parameters: { layout: 'fullscreen' },
  args: { mode: 'login', state: 'ready' },
  argTypes: {
    mode: { control: 'select', options: ['login', 'register'] },
    state: {
      control: 'select',
      options: ['ready', 'validation', 'pending', 'error'],
    },
  },
  render: function AuthWorkbench(args) {
    return <AuthPreview key={`${args.mode}-${args.state}`} {...args} />;
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;
export const SignIn: Story = {};
export const Registration: Story = { args: { mode: 'register' } };
export const Validation: Story = {
  args: { mode: 'register', state: 'validation' },
};
export const Pending: Story = { args: { state: 'pending' } };
export const ServerError: Story = { args: { state: 'error' } };
