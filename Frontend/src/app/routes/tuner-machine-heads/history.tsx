import { EntityHistory } from '@/components/entities/entity-history';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadHistoryRoute() {
  return <EntityHistory entity={tunerMachineHeadDefinition} />;
}
