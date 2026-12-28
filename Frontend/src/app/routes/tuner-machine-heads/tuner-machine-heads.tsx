import { SearchDirectoryPage } from '@/app/search-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadsRoute() {
  return (
    <SearchDirectoryPage
      entity={tunerMachineHeadDefinition}
      context={filterContexts.tunerMachineHeads}
      contexts={filterContexts}
    />
  );
}
