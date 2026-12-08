import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useDeleteGuitar } from '@/features/guitars/api/delete-guitar';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';

export default function GuitarManagerRoute() {
  return (
    <EntityDirectoryPage
      entity={guitarDefinition}
      management={{ useDelete: useDeleteGuitar }}
    />
  );
}
