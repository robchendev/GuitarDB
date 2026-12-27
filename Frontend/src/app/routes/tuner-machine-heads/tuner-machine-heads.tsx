import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadsRoute() {
  return <EntityDirectoryPage entity={tunerMachineHeadDefinition} />;
}
