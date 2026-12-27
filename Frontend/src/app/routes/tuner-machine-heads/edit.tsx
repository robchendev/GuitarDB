import { EntityEditor } from '@/components/entities/entity-editor';
import { tunerMachineHeadDefinition } from '@/features/tuner-machine-heads/components/tuner-machine-head-definition';
import { TunerMachineHeadForm } from '@/features/tuner-machine-heads/components/tuner-machine-head-form';

export default function EditTunerMachineHead() {
  return (
    <EntityEditor
      entity={tunerMachineHeadDefinition}
      form={TunerMachineHeadForm}
      mode="edit"
    />
  );
}
