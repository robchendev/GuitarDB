import type { FilterOptionsProps } from '@/types/entity-filters';
import { matchesLookup } from '@/utils/lookup';

import { guitarTypeLabels } from '../types/specifications';

export function GuitarTypeFilterOptions({
  query,
  value,
  children,
}: FilterOptionsProps) {
  const options = Object.entries(guitarTypeLabels).map(([id, name]) => ({
    id: Number(id),
    name,
  }));
  return children({
    results:
      query === null
        ? undefined
        : options.filter((option) => matchesLookup(option, query)),
    name: options.find((option) => option.id === value)?.name,
    pending: false,
    error: null,
    selectedError: null,
    selectedResolved: true,
  });
}
