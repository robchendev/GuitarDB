import { useSearchParams, Link } from 'react-router';
import { filterContexts } from '@/app/config/filter-contexts';

import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useTutorials } from '@/features/tutorials/api/get-tutorials';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';
import { useAuth } from '@/lib/auth';
import type { DirectorySearchParams } from '@/types/entity-filters';

import styles from './tutorials.module.css';

function useSortedTutorials(
  params: DirectorySearchParams,
  enabled: boolean,
  retain: boolean,
) {
  const [search] = useSearchParams();
  return useTutorials(params, enabled, retain, search.get('sort') ?? 'newest');
}

const directoryDefinition = {
  ...tutorialDefinition,
  useDirectory: useSortedTutorials,
};

export default function TutorialsRoute() {
  const [search, setSearch] = useSearchParams();
  const { roles } = useAuth();
  const sort = search.get('sort') ?? 'newest';
  return (
    <div className={styles.directory}>
      <EntityDirectoryPage
        entity={directoryDefinition}
        context={filterContexts.tutorials}
        contexts={filterContexts}
        toolbar={
          <div className={styles.toolbar}>
            {roles.includes('Admin') && (
              <Link to="/admin/tutorial-tags">Manage tutorial tags</Link>
            )}
            <label>
              Sort
              <select
                value={sort}
                onChange={(event) => {
                  const next = new URLSearchParams(search);
                  next.set('sort', event.currentTarget.value);
                  next.delete('p');
                  setSearch(next);
                }}
              >
                <option value="newest">Newest</option>
                <option value="likes">Likes · all time</option>
                <option value="likes24h">Likes · 24 hours</option>
                <option value="likes7d">Likes · 7 days</option>
              </select>
            </label>
          </div>
        }
      />
    </div>
  );
}
