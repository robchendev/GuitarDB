import { useSearchParams } from 'react-router';

import { boundedInteger } from '@/utils/pagination';

export function usePagination() {
  const [search, setSearch] = useSearchParams();
  const page = boundedInteger(search.get('p'), 1, 1, 2_147_483_647);
  const pageSize = boundedInteger(search.get('s'), 20, 5, 50);
  function update(
    values: Record<string, string>,
    resetPage = false,
    source: URLSearchParams = search,
  ) {
    const next = new URLSearchParams(source);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (resetPage) next.set('p', '1');
    setSearch(next);
  }
  function reset() {
    setSearch(new URLSearchParams());
  }
  return {
    page,
    pageSize,
    search,
    update,
    setPage: (value: number) => update({ p: String(value) }),
    setPageSize: (value: number) => update({ s: String(value) }, true),
    setFilter: (key: string, value: string) =>
      value ? update({ [key]: value, s: '20' }, true) : reset(),
  };
}
