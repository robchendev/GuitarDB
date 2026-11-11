import { useSearchParams } from 'react-router';
import type { GuitarSearchParams } from './models';
import { boundedInteger } from '../../lib/pagination';

export function usePaginatedDirectory() {
  const [search, setSearch] = useSearchParams();
  const params: GuitarSearchParams = {
    page: boundedInteger(search.get('p'), 1, 1, 2_147_483_647),
    pageSize: boundedInteger(search.get('s'), 20, 5, 50),
    name: search.get('n') ?? '',
  };
  function update(next: GuitarSearchParams) {
    const query = new URLSearchParams();
    if (next.page !== 1 || next.pageSize !== 20 || next.name) {
      query.set('p', String(next.page));
      query.set('s', String(next.pageSize));
      if (next.name) query.set('n', next.name);
    }
    setSearch(query);
  }
  return { params, update };
}
