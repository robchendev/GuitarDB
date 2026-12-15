import type { Meta, StoryObj } from '@storybook/react-vite';

import { ServerDiagnosticView } from './server-diagnostic-view';

const meta = {
  title: 'Feedback/Server diagnostics',
  component: ServerDiagnosticView,
  args: { diagnostic: null },
} satisfies Meta<typeof ServerDiagnosticView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithDetails: Story = {
  args: {
    diagnostic: {
      statusCode: 500,
      message: 'Sample server error',
      details:
        'SampleException: The operation could not be completed.\n   at ExampleService.ReadEntities()\n   at ExampleController.Get()',
    },
  },
};
export const MissingDetails: Story = {
  args: {
    diagnostic: {
      statusCode: 500,
      message: 'Sample server error',
      details: null,
    },
  },
};
export const LongDetails: Story = {
  args: {
    diagnostic: {
      statusCode: 500,
      message: 'Sample server error',
      details: `SampleException: ${'UnbrokenDiagnosticValue'.repeat(12)}\n${'   at ExampleService.ReadEntities()\n'.repeat(35)}`,
    },
  },
};
