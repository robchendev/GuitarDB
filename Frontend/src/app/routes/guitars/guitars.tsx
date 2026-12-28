import { useSearchParams } from 'react-router';
import { filterContexts } from '@/app/config/filter-contexts';

import { SearchDirectoryPage } from '@/app/search-directory';
import { useGuitars } from '@/features/guitars/api/get-guitars';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import type { DirectorySearchParams } from '@/types/entity-filters';

import styles from './guitars.module.css';

function useSortedGuitars(
  params: DirectorySearchParams,
  enabled: boolean,
  retain: boolean,
) {
  const [search] = useSearchParams();
  return useGuitars(params, enabled, retain, search.get('sort') ?? 'newest');
}

const directoryDefinition = {
  ...guitarDefinition,
  useDirectory: useSortedGuitars,
};

export default function GuitarDirectoryRoute() {
  const [search, setSearch] = useSearchParams();
  return (
    <SearchDirectoryPage
      entity={directoryDefinition}
      context={filterContexts.guitars}
      contexts={filterContexts}
      toolbar={
        <label className={styles.sort}>
          Sort
          <select
            value={search.get('sort') ?? 'newest'}
            onChange={(event) => {
              const next = new URLSearchParams(search);
              next.set('sort', event.currentTarget.value);
              next.delete('p');
              setSearch(next);
            }}
          >
            <option value="newest">Newest</option>
            <option value="popularity">Popularity</option>
          </select>
        </label>
      }
    />
  );
}
