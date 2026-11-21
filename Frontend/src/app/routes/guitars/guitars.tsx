import { useSearchParams } from 'react-router';

import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useGuitars } from '@/features/guitars/api/get-guitars';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { GuitarFilters } from '@/features/guitars/components/guitar-filters';
import { readGuitarFilters } from '@/features/guitars/guitar-filters';
import type { GuitarSearchParams } from '@/features/guitars/types/guitar';

function useFilteredGuitars(
  params: GuitarSearchParams,
  enabled: boolean,
  retain: boolean,
) {
  const [search] = useSearchParams();
  const filters = readGuitarFilters(search);
  return useGuitars(
    { ...params, filters },
    enabled && filters !== null,
    retain,
  );
}

const directory = {
  ...guitarDefinition,
  useDirectory: useFilteredGuitars,
};

export default function GuitarDirectoryRoute() {
  return <EntityDirectoryPage entity={directory} filters={<GuitarFilters />} />;
}
