import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';

import { beginRequest } from '@/stores/loading';

import { LoadingIndicator } from './loading-indicator';

const meta = {
  title: 'Feedback/Loading Indicator',
  component: LoadingIndicator,
  render: function LoadingWorkbench() {
    useEffect(() => beginRequest(), []);
    return <LoadingIndicator />;
  },
} satisfies Meta<typeof LoadingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InProgress: Story = {};
