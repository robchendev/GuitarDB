import toast from 'react-hot-toast';

import { useDeleteGuitar } from '../api/delete-guitar';
import type { Guitar } from '../types/guitar';

import { DeleteGuitarDialogView } from './delete-guitar-dialog-view';

export function DeleteGuitarDialog({
  guitar,
  close,
}: {
  guitar: Guitar;
  close: () => void;
}) {
  const mutation = useDeleteGuitar();
  return (
    <DeleteGuitarDialogView
      guitar={guitar}
      busy={mutation.isPending}
      error={mutation.isError ? mutation.error : undefined}
      close={close}
      confirm={() =>
        mutation.mutate(guitar.id, {
          onSuccess: () => {
            close();
            toast.success(`Guitar '${guitar.name}' deleted`);
          },
        })
      }
    />
  );
}
