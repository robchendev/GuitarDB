import toast from 'react-hot-toast';

import type {
  EntityFrame,
  EntityManagement,
  EntityRecord,
} from '@/types/entities';

import { DeleteEntityDialogView } from './delete-entity-dialog-view';

export function DeleteEntityDialog({
  entity,
  record,
  useDelete,
  close,
}: EntityManagement & {
  entity: Pick<EntityFrame, 'label'>;
  record: Pick<EntityRecord, 'id' | 'name'>;
  close: () => void;
}) {
  const mutation = useDelete();
  return (
    <DeleteEntityDialogView
      entity={entity}
      record={record}
      busy={mutation.isPending}
      error={mutation.isError ? mutation.error : undefined}
      close={close}
      confirm={() =>
        mutation.mutate(record.id, {
          onSuccess: () => {
            close();
            toast.success(`${entity.label} '${record.name}' deleted`);
          },
        })
      }
    />
  );
}
