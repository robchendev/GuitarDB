import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useDeleteGuitarist } from '@/features/guitarists/api/delete-guitarist';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristManagerRoute() {
  return (
    <EntityDirectoryPage
      entity={guitaristDefinition}
      management={{ useDelete: useDeleteGuitarist }}
    />
  );
}
