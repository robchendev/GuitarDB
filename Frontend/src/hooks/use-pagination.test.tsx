import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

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
        totalPages: Math.ceil(200 / pagination.pageSize),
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

it('renders a bounded page window with honest first/last, loading and unavailable bounds', async () => {
  const onPage = vi.fn();
  const user = userEvent.setup();
  const props = {
    page: 1,
    pageSize: 5,
    pagination: {
      currentPage: 1,
      itemsPerPage: 5,
      totalItems: 25,
      totalPages: 5,
    },
    loading: false,
    onPage,
  };
  const view = render(<PaginationControls {...props} />);
  const pager = screen.getByRole('group', { name: 'Pagination' });
  expect(
    within(pager)
      .getAllByRole('button')
      .map((b) => b.textContent?.trim()),
  ).toEqual(['First', 'Prev', '1', '2', '...', '5', 'Next', 'Last']);
  expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(screen.getByRole('button', { name: 'First' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Prev' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Page 2' }));
  await user.click(screen.getByRole('button', { name: 'Last' }));
  expect(onPage.mock.calls).toEqual([[2], [5]]);
  view.rerender(
    <PaginationControls
      {...props}
      page={25}
      pagination={{
        ...props.pagination,
        currentPage: 25,
        totalItems: 250,
        totalPages: 50,
      }}
    />,
  );
  expect(
    within(pager)
      .getAllByRole('button', { name: /^Page \d+$/ })
      .map((b) => b.textContent),
  ).toEqual(['1', '24', '25', '26', '50']);
  expect(
    within(pager).getAllByRole('button', { name: /Jump to page/ }),
  ).toHaveLength(2);
  view.rerender(<PaginationControls {...props} page={5} />);
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Last' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Prev' }));
  await user.click(screen.getByRole('button', { name: 'First' }));
  expect(onPage.mock.calls.slice(2)).toEqual([[4], [1]]);
  view.rerender(<PaginationControls {...props} loading />);
  expect(
    within(pager)
      .getAllByRole('button')
      .every((b) => b.hasAttribute('disabled')),
  ).toBe(true);
  view.rerender(
    <PaginationControls {...props} pagination={undefined} loading />,
  );
  expect(pager).toHaveAttribute('aria-busy', 'true');
  expect(within(pager).getByRole('status')).toHaveTextContent('Loading pages');
  view.rerender(<PaginationControls {...props} pagination={undefined} />);
  expect(pager).toHaveTextContent('Pages unavailable');
  view.rerender(
    <PaginationControls
      {...props}
      pagination={{ ...props.pagination, totalItems: 0, totalPages: 0 }}
    />,
  );
  expect(
    within(pager)
      .getAllByRole('button')
      .map((b) => b.textContent?.trim()),
  ).toEqual(['First', 'Prev', 'Next', 'Last']);
  expect(
    within(pager)
      .getAllByRole('button')
      .every((b) => b.hasAttribute('disabled')),
  ).toBe(true);
});

it('applies first, numbered, next, last and previous pages without losing filters/size or browser history', async () => {
  const { router } = renderRoute(<Paging />, '/guitars?p=4&s=10&n=Stage');
  const user = userEvent.setup();
  for (const [name, page] of [
    ['First', 1],
    ['Page 2', 2],
    ['Next', 3],
    ['Last', 20],
    ['Prev', 19],
  ] as const) {
    await user.click(screen.getByRole('button', { name }));
    const query = new URLSearchParams(router.state.location.search);
    expect(query.get('p')).toBe(String(page));
    expect(query.get('s')).toBe('10');
    expect(query.get('n')).toBe('Stage');
    expect(
      screen.getByRole('button', { name: `Page ${page}` }),
    ).toHaveAttribute('aria-current', 'page');
  }
  await act(() => router.navigate(-1));
  expect(screen.getByRole('button', { name: 'Page 20' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await act(() => router.navigate(1));
  expect(screen.getByRole('button', { name: 'Page 19' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

it('opens one page-jump modal from either ellipsis, validates input and preserves URL history on Enter', async () => {
  const { router } = renderRoute(<Paging />, '/guitars?p=20&s=5&n=Stage');
  const user = userEvent.setup();
  const before = router.state.location.search;
  const first = screen.getByRole('button', {
    name: 'Jump to page; pages 2 to 18 omitted',
  });
  await user.click(first);
  const dialog = screen.getByRole('dialog', { name: 'Go to page' });
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  const input = within(dialog).getByRole('textbox', { name: 'Page number' });
  expect(input).toHaveFocus();
  expect(input).toHaveAccessibleDescription('Pages 1 to 40.');
  for (const value of ['', '0', '41', '2.5']) {
    await user.clear(input);
    if (value) await user.type(input, value);
    await user.keyboard('{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a whole page number from 1 to 40.',
    );
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(
      'Pages 1 to 40. Enter a whole page number from 1 to 40.',
    );
    expect(dialog).toBeVisible();
    expect(router.state.location.search).toBe(before);
  }
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(first).toHaveFocus();
  expect(first).toHaveAttribute('aria-expanded', 'false');
  expect(router.state.location.search).toBe(before);
  await user.click(
    screen.getByRole('button', {
      name: 'Jump to page; pages 22 to 39 omitted',
    }),
  );
  const secondDialog = screen.getByRole('dialog', { name: 'Go to page' });
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  const second = within(secondDialog).getByRole('textbox', {
    name: 'Page number',
  });
  expect(second).toHaveFocus();
  await user.type(second, '17');
  expect(router.state.location.search).toBe(before);
  await user.keyboard('{Enter}');
  expect(new URLSearchParams(router.state.location.search).get('p')).toBe('17');
  expect(new URLSearchParams(router.state.location.search).get('s')).toBe('5');
  expect(new URLSearchParams(router.state.location.search).get('n')).toBe(
    'Stage',
  );
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Page 17' })).toHaveFocus(),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await act(() => router.navigate(-1));
  expect(screen.getByRole('button', { name: 'Page 20' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await act(() => router.navigate(1));
  expect(screen.getByRole('button', { name: 'Page 17' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(fetch).not.toHaveBeenCalled();
});

it('Close cancels the modal without navigation and restores its ellipsis focus', async () => {
  const user = userEvent.setup();
  const { router } = renderRoute(<Paging />, '/guitars?p=20&s=5');
  const trigger = screen.getByRole('button', {
    name: 'Jump to page; pages 2 to 18 omitted',
  });
  await user.click(trigger);
  const dialog = screen.getByRole('dialog', { name: 'Go to page' });
  expect(
    within(dialog).getByRole('textbox', { name: 'Page number' }),
  ).toHaveFocus();
  await user.click(within(dialog).getByRole('button', { name: 'Close' }));
  expect(trigger).toHaveFocus();
  expect(router.state.location.search).toBe('?p=20&s=5');
  expect(fetch).not.toHaveBeenCalled();
});

it('blocks page-jump submission while loading without blocking cancellation', async () => {
  const user = userEvent.setup();
  const onPage = vi.fn();
  const props = {
    page: 20,
    pageSize: 5,
    loading: false,
    onPage,
    pagination: {
      currentPage: 20,
      itemsPerPage: 5,
      totalItems: 200,
      totalPages: 40,
    },
  };
  const view = render(<PaginationControls {...props} />);
  await user.click(
    screen.getByRole('button', { name: 'Jump to page; pages 2 to 18 omitted' }),
  );
  await user.type(screen.getByRole('textbox', { name: 'Page number' }), '17');
  view.rerender(<PaginationControls {...props} loading />);
  const dialog = screen.getByRole('dialog', { name: 'Go to page' });
  expect(
    within(dialog).getByRole('textbox', { name: 'Page number' }),
  ).toBeDisabled();
  expect(within(dialog).getByRole('button', { name: 'Go' })).toBeDisabled();
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('group', { name: 'Pagination' })).toHaveFocus();
  expect(onPage).not.toHaveBeenCalled();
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
