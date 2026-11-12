import type { Meta, StoryObj } from '@storybook/react-vite';
import { action } from 'storybook/actions';

import { PaginationControls } from './pagination-controls';

const meta = {
  title: 'Tables/Pagination',
  component: PaginationControls,
  args: {
    page: 1,
    pageSize: 20,
    pagination: {
      currentPage: 1,
      itemsPerPage: 20,
      totalItems: 60,
      totalPages: 3,
    },
    loading: false,
    onPage: action('Page requested'),
    onPageSize: action('Page size requested'),
  },
} satisfies Meta<typeof PaginationControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstPage: Story = {};
export const MiddlePage: Story = { args: { page: 2 } };
export const LastPage: Story = { args: { page: 3 } };
export const Loading: Story = { args: { loading: true } };
export const Narrow: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
