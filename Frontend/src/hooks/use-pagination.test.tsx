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
  await user.click(
    screen.getByRole('button', { name: 'Execute change page size' }),
  );
  expect(new URLSearchParams(router.state.location.search).get('p')).toBe('1');
  expect(new URLSearchParams(router.state.location.search).get('s')).toBe('25');
  await act(() => router.navigate(-1));
  expect(screen.getByText('current page size: 10')).toBeVisible();
  await act(() => router.navigate(1));
  expect(screen.getByText('current page size: 25')).toBeVisible();
});
