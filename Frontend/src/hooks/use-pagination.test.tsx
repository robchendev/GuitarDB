import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { renderRoute } from '@/testing/render';

import { usePagination } from './use-pagination';

function Paging() {
  const pagination = usePagination();
  return (
    <PaginationControls
      page={pagination.page}
      pageSize={pagination.pageSize}
      pagination={{
        currentPage: pagination.page,
        itemsPerPage: pagination.pageSize,
        totalItems: 200,
        totalPages: 40,
      }}
      loading={false}
      onPage={pagination.setPage}
      onPageSize={pagination.setPageSize}
    />
  );
}

it('page-size changes reset the page and back/forward restores the applied page size', async () => {
  const { router } = renderRoute(<Paging />, '/guitars?p=4&s=10');
  const user = userEvent.setup();
  await user.clear(screen.getByRole('spinbutton', { name: 'Page size' }));
  await user.type(screen.getByRole('spinbutton', { name: 'Page size' }), '25');
  await user.click(screen.getByRole('button', { name: 'Apply' }));
  expect(new URLSearchParams(router.state.location.search).get('p')).toBe('1');
  expect(new URLSearchParams(router.state.location.search).get('s')).toBe('25');
  await act(() => router.navigate(-1));
  expect(screen.getByText('Current: 10')).toBeVisible();
  expect(screen.getByRole('spinbutton', { name: 'Page size' })).toHaveValue(10);
  await act(() => router.navigate(1));
  expect(screen.getByText('Current: 25')).toBeVisible();
  expect(screen.getByRole('spinbutton', { name: 'Page size' })).toHaveValue(25);
});

it('keeps an invalid draft local with associated feedback until a valid size is explicitly applied', async () => {
  const { router } = renderRoute(<Paging />, '/guitars?p=4&s=10');
  const user = userEvent.setup();
  const input = screen.getByRole('spinbutton', { name: 'Page size' });
  await user.clear(input);
  await user.type(input, '51');
  expect(input).toHaveAccessibleDescription(
    'Page size must be a whole number between 5 and 50.',
  );
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  expect(router.state.location.search).toBe('?p=4&s=10');
  expect(screen.getByText('Current: 10')).toBeVisible();
  await user.clear(input);
  await user.type(input, '25');
  expect(screen.getByText('Current: 10')).toBeVisible();
  expect(router.state.location.search).toBe('?p=4&s=10');
  await user.click(screen.getByRole('button', { name: 'Apply' }));
  expect(screen.getByText('Current: 25')).toBeVisible();
  expect(new URLSearchParams(router.state.location.search).get('p')).toBe('1');
  expect(new URLSearchParams(router.state.location.search).get('s')).toBe('25');
});
