import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import toast from 'react-hot-toast';

import { rateLimitMessage } from '@/lib/rate-limit';

import { Notification } from './notification';
import { notifyRateLimit } from './notify-rate-limit';

const meta = {
  title: 'Feedback/Notifications',
  component: Notification,
  args: { message: 'Notification preview', kind: 'success' },
  argTypes: {
    kind: { control: 'radio', options: ['success', 'error', 'rate-limit'] },
  },
  render: function NotificationWorkbench({ message, kind }) {
    useEffect(() => () => toast.remove(), []);
    return (
      <>
        <button
          type="button"
          onClick={() =>
            kind === 'rate-limit'
              ? notifyRateLimit(message)
              : toast[kind](message)
          }
        >
          Preview notification
        </button>
        <Notification />
      </>
    );
  },
} satisfies Meta<{ message: string; kind: 'success' | 'error' | 'rate-limit' }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};
export const Error: Story = { args: { kind: 'error' } };
export const RateLimited: Story = {
  args: { kind: 'rate-limit', message: rateLimitMessage(45) },
};
export const RateLimitedWithoutWait: Story = {
  args: { kind: 'rate-limit', message: rateLimitMessage() },
};
export const RegistrationLimited: Story = {
  args: { kind: 'rate-limit', message: rateLimitMessage(86400) },
};
export const LongMessage: Story = {
  args: {
    message:
      'A-long-unbroken-notification-message-that-stays-readable-without-leaving-the-viewport-on-a-narrow-screen',
  },
};
