import { useRef } from 'react';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { Modal } from '@/components/ui/dialog/modal';
import type { CatalogExcerpt } from '@/types/catalog';

import { useDeleteMaterial } from '../api/delete-material';

export function DeleteMaterialDialog({
  material,
  close,
  onDeleted,
}: {
  material: CatalogExcerpt;
  close: () => void;
  onDeleted: () => void;
}) {
  const mutation = useDeleteMaterial();
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      title={`Confirm deletion for "${material.name}" (#${material.id})`}
      busy={mutation.isPending}
      onClose={close}
      initialFocus={cancel}
    >
      <p>
        Permanently delete {material.name} (#{material.id})? This cannot be
        undone. Materials referenced by any guitar or revision cannot be
        deleted.
      </p>
      {mutation.error && <ErrorPanel error={mutation.error} />}
      <div className={actions.bottomRow}>
        <button
          ref={cancel}
          type="button"
          className={actions.secondary}
          disabled={mutation.isPending}
          onClick={close}
        >
          Cancel
        </button>
        <button
          type="button"
          className={actions.secondary}
          disabled={mutation.isPending}
          onClick={() =>
            mutation.mutate(material.id, {
              onSuccess: () => {
                onDeleted();
                toast.success(`Deleted ${material.name} (#${material.id}).`);
              },
            })
          }
        >
          Delete material
        </button>
      </div>
    </Modal>
  );
}
