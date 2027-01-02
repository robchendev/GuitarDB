import { type ComponentProps, useState } from 'react';
import { useNavigate } from 'react-router';

import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';
import type {
  EntityFrame,
  EntityManagement,
  EntityRecord,
} from '@/types/entities';

import { DeleteEntityDialog } from './delete-entity-dialog';

export function DeleteEntityAction(
  props: ComponentProps<typeof DeleteEntityButton>,
) {
  return <DeleteEntityButton key={props.record.id} {...props} />;
}

function DeleteEntityButton({
  entity,
  record,
  useDelete,
}: EntityManagement & {
  entity: Pick<EntityFrame, 'label' | 'path'>;
  record: Pick<EntityRecord, 'id' | 'name'>;
}) {
  const { roles } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  if (!roles.includes('Admin')) return null;
  return (
    <>
      <button
        className={actions.secondary}
        type="button"
        onClick={() => setOpen(true)}
      >
        Delete
      </button>
      {open && (
        <DeleteEntityDialog
          entity={entity}
          record={record}
          useDelete={useDelete}
          close={() => setOpen(false)}
          onDeleted={() => void navigate(entity.path)}
        />
      )}
    </>
  );
}
