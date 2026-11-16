import type { Meta, StoryObj } from '@storybook/react-vite';
import { Link, MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import { ErrorPanel } from './error-panel';
import { PageFeedback } from './page-feedback';

const meta = {
  title: 'Feedback/Page recovery',
  component: PageFeedback,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    title: 'Not Found',
    actions: (
      <button type="button" onClick={action('Home requested')}>
        Return to Homepage
      </button>
    ),
  },
} satisfies Meta<typeof PageFeedback>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NotFound: Story = {};
export const RouteError: Story = {
  args: {
    title: 'Unable to display this page',
    children: (
      <ErrorPanel
        error={new Error('The requested page could not be loaded.')}
      />
    ),
    actions: (
      <>
        <Link to="/guitars">All Guitars</Link>
        <button type="button" onClick={action('Reload requested')}>
          Reload
        </button>
      </>
    ),
  },
};
