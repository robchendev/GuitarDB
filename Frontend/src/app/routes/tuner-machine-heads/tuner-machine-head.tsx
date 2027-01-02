import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeleteTunerMachineHead } from '@/features/tuner-machine-heads/api/delete-tuner-machine-head';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';

export default function TunerMachineHeadRoute() {
  return (
    <EntityDetails
      entity={tunerMachineHeadDefinition}
      editingAction={(tuner) => (
        <DeleteEntityAction
          key={tuner.id}
          entity={tunerMachineHeadDefinition}
          record={tuner}
          useDelete={useDeleteTunerMachineHead}
        />
      )}
    />
  );
}
