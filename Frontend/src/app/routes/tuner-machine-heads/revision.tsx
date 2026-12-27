import { EntityRevision } from '@/components/entities/entity-revision';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadRevisionRoute() {
  return <EntityRevision entity={tunerMachineHeadDefinition} />;
}
