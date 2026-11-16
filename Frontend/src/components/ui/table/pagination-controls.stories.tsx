import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { useState } from 'react';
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
      totalItems: 100,
      totalPages: 5,
    },
    loading: false,
    onPage: action('Page requested'),
    onPageSize: action('Page size requested'),
  },
  render: function PaginationWorkbench(
    args: ComponentProps<typeof PaginationControls>,
  ) {
    const [page, setPage] = useState(args.page);
    const [pageSize, setPageSize] = useState(args.pageSize);
    return (
      <PaginationControls
        {...args}
        page={page}
        pageSize={pageSize}
        pagination={
          args.pagination && {
            ...args.pagination,
            currentPage: page,
            itemsPerPage: pageSize,
            totalPages: Math.ceil(args.pagination.totalItems / pageSize),
          }
        }
        onPage={(value) => {
          args.onPage(value);
          setPage(value);
        }}
        {...(args.onPageSize
          ? {
              onPageSize: (value: number) => {
                args.onPageSize?.(value);
                setPageSize(value);
                setPage(1);
              },
            }
          : {})}
      />
    );
  },
} satisfies Meta<typeof PaginationControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstPage: Story = {};
export const MiddlePage: Story = { args: { page: 3 } };
export const LastPage: Story = { args: { page: 5 } };
export const ManyPages: Story = {
  args: {
    page: 25,
    pagination: {
      currentPage: 25,
      itemsPerPage: 20,
      totalItems: 1000,
      totalPages: 50,
    },
  },
};
export const SinglePage: Story = {
  args: {
    pagination: {
      currentPage: 1,
      itemsPerPage: 20,
      totalItems: 12,
      totalPages: 1,
    },
  },
};
export const Empty: Story = {
  args: {
    pagination: {
      currentPage: 1,
      itemsPerPage: 20,
      totalItems: 0,
      totalPages: 0,
    },
  },
};
export const MissingMetadata: Story = { args: { pagination: undefined } };
export const Loading: Story = { args: { loading: true } };
export const Narrow: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
