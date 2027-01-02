import { EntityDetails } from '@/components/entities/entity-details';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadRoute() {
  return <EntityDetails entity={tunerMachineHeadDefinition} />;
}
