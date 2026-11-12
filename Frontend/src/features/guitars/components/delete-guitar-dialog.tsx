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
        Delete this guitar? Its revision history will remain, but the guitar
        will no longer be listed.
      </p>
      {mutation.isError && <ErrorPanel error={mutation.error} />}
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
          Delete guitar
        </button>
      </div>
    </Modal>
  );
}
