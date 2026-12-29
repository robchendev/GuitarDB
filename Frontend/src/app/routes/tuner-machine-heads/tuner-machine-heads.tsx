import { SearchDirectoryPage } from '@/app/search-directory';
import { searchFilters } from '@/app/config/search-filters';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadsRoute() {
  return (
    <SearchDirectoryPage
      entity={tunerMachineHeadDefinition}
      filterConfig={searchFilters.tunerMachineHeads}
    />
  );
}
