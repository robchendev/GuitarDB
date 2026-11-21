import { useSearchParams } from 'react-router';

import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useGuitars } from '@/features/guitars/api/get-guitars';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { GuitarMakerFilters } from '@/features/guitars/components/guitar-maker-filters';
import type { GuitarSearchParams } from '@/features/guitars/types/guitar';
import { routeId } from '@/utils/pagination';

function useMakerFilteredGuitars(
  params: GuitarSearchParams,
  enabled: boolean,
  retain: boolean,
) {
  const [search] = useSearchParams();
  return useGuitars(
    {
      ...params,
      brandId: routeId(search.get('brandId') ?? undefined),
      luthierId: routeId(search.get('luthierId') ?? undefined),
    },
    enabled,
    retain,
  );
}

const directory = {
  ...guitarDefinition,
  useDirectory: useMakerFilteredGuitars,
};

export default function GuitarDirectoryRoute() {
  return (
    <EntityDirectoryPage entity={directory} filters={<GuitarMakerFilters />} />
  );
}
