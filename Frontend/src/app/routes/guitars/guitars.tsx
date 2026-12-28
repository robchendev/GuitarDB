import { useSearchParams } from 'react-router';
import { filterContexts } from '@/app/config/filter-contexts';

import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useGuitars } from '@/features/guitars/api/get-guitars';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import type { DirectorySearchParams } from '@/types/entity-filters';

import styles from './guitars.module.css';
import {
  SoundProfilePreferenceActionContext,
  type SoundProfilePreferenceActionProps,
} from '@/components/sound-profile/sound-profile-filter-preferences';
import { UseSoundProfilePreferences } from '@/features/users/components/use-sound-profile-preferences';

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

function renderPreferenceAction(props: SoundProfilePreferenceActionProps) {
  return <UseSoundProfilePreferences {...props} />;
}

export default function GuitarDirectoryRoute() {
  const [search, setSearch] = useSearchParams();
  const directory = (
    <EntityDirectoryPage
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
  return (
    <SoundProfilePreferenceActionContext value={renderPreferenceAction}>
      {directory}
    </SoundProfilePreferenceActionContext>
  );
}
