import type { Meta, StoryObj } from '@storybook/react-vite';

import { TextArea } from './text-area';

const meta = {
  title: 'Forms/Text Area',
  component: TextArea,
  args: { label: 'Description', rows: 8 },
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Multiline: Story = {
  args: {
    defaultValue:
      'A steel-string acoustic guitar.\nA second paragraph for manual resize and wrapping review.',
  },
};
export const Disabled: Story = { args: { disabled: true } };
export const Invalid: Story = {
  args: { label: 'Comment', rows: 4, error: 'Please enter a comment' },
};
