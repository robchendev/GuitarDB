import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useDeleteLuthier } from '@/features/luthiers/api/delete-luthier';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierManagerRoute() {
  return (
    <EntityDirectoryPage
      entity={luthierDefinition}
      management={{ useDelete: useDeleteLuthier }}
    />
  );
}
