import { useSearchParams } from 'react-router';
import { boundedInteger } from './pagination';

export function usePagination(defaultPageSize = 20) {
  const [search, setSearch] = useSearchParams();
  const page = boundedInteger(search.get('p'), 1, 1, 2_147_483_647);
  const pageSize = boundedInteger(search.get('s'), defaultPageSize, 5, 50);
  function update(values: Record<string, string>, resetPage = false) {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (resetPage) next.set('p', '1');
    setSearch(next);
  }
  return {
    page,
    pageSize,
    search,
    update,
    setPage: (value: number) => update({ p: String(value) }),
    setPageSize: (value: number) => update({ s: String(value) }, true),
    reset: () => setSearch(new URLSearchParams()),
  };
}
