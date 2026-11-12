import type { Meta, StoryObj } from '@storybook/react-vite';
import { action } from 'storybook/actions';

import { ErrorPanel } from './error-panel';

const meta = {
  title: 'Feedback/Error Panel',
  component: ErrorPanel,
  args: { error: new Error('The request could not be completed.') },
} satisfies Meta<typeof ErrorPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Message: Story = {};
export const Retry: Story = { args: { retry: action('Retry requested') } };
export const LongMessage: Story = {
  args: {
    error: new Error(
      'An-unbroken-diagnostic-value-that-must-wrap-without-overflowing-the-responsive-page-or-component-container',
    ),
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
