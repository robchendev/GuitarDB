import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import { Modal } from '@/components/ui/dialog/modal';

import { useDeleteGuitar } from '../api/delete-guitar';
import type { Guitar } from '../types/guitar';

export function DeleteGuitarDialog({
  guitar,
  close,
}: {
  guitar: Guitar;
  close: () => void;
}) {
  const mutation = useDeleteGuitar();
  return (
    <Modal
      title={`Confirm deletion for "${guitar.name}"`}
      busy={mutation.isPending}
      onClose={close}
    >
      <p>
        Are you sure you want to delete this Guitar? For every existing entity
        that references this guitar, their foreign key ID to the guitar will be
        set to NULL.
      </p>
      {mutation.isError && <ErrorPanel error={mutation.error} />}
      <p>TODO add a better cancel button</p>
      <div>
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() =>
            mutation.mutate(guitar.id, {
              onSuccess: () => {
                close();
                toast.success(`Guitar '${guitar.name}' deleted`);
              },
            })
          }
        >
          Submit
        </button>
      </div>
    </Modal>
  );
}
