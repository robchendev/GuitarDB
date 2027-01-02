import { useLayoutEffect, useRef } from 'react';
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
  onDeleted,
}: EntityManagement & {
  entity: Pick<EntityFrame, 'label'>;
  record: Pick<EntityRecord, 'id' | 'name'>;
  close: () => void;
  onDeleted: () => void;
}) {
  const isMounted = useRef(false);
  useLayoutEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);
  const mutation = useDelete(() => {
    if (!isMounted.current) return;
    close();
    toast.success(`${entity.label} '${record.name}' deleted`);
    onDeleted();
  });
  return (
    <DeleteEntityDialogView
      entity={entity}
      record={record}
      busy={mutation.isPending}
      error={mutation.isError ? mutation.error : undefined}
      close={close}
      confirm={() => mutation.mutate(record.id)}
    />
  );
}
