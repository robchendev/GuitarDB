import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { DeleteGuitarDialog } from '@/features/guitars/components/delete-guitar-dialog';

export default function GuitarManagerRoute() {
  return (
    <EntityDirectoryPage
      entity={guitarDefinition}
      management={{
        dialog: (record, close) => (
          <DeleteGuitarDialog guitar={record} close={close} />
        ),
      }}
    />
  );
}
