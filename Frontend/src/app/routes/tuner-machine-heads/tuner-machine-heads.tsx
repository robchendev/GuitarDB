import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadsRoute() {
  return (
    <EntityDirectoryPage
      entity={tunerMachineHeadDefinition}
      context={filterContexts.tunerMachineHeads}
      contexts={filterContexts}
    />
  );
}
