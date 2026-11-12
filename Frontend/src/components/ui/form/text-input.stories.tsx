import type { Meta, StoryObj } from '@storybook/react-vite';

import { TextInput } from './text-input';

const meta = {
  title: 'Forms/Text Input',
  component: TextInput,
  args: { label: 'Username', autoComplete: 'off' },
} satisfies Meta<typeof TextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Populated: Story = {
  args: { defaultValue: 'guitar-contributor' },
};
export const SelectedText: Story = {
  args: {
    defaultValue: 'guitar-contributor',
    ref: (input) => {
      input?.focus();
      input?.select();
    },
  },
};
export const Disabled: Story = {
  args: { defaultValue: 'guitar-contributor', disabled: true },
};
export const Invalid: Story = {
  args: { error: 'Username must be at least 3 characters' },
};
export const Password: Story = {
  args: { label: 'Password', type: 'password' },
};
