import { ErrorPanel } from '@/components/errors/error-panel';
import { Modal } from '@/components/ui/dialog/modal';

import type { Guitar } from '../types/guitar';

export function DeleteGuitarDialogView({
  guitar,
  busy,
  error,
  close,
  confirm,
}: {
  guitar: Guitar;
  busy: boolean;
  error?: unknown;
  close: () => void;
  confirm: () => void;
}) {
  return (
    <Modal
      title={`Confirm deletion for "${guitar.name}"`}
      busy={busy}
      onClose={close}
    >
      <p>
        Delete this guitar? Its revision history will remain, but the guitar
        will no longer be listed.
      </p>
      {error !== undefined && <ErrorPanel error={error} />}
      <div>
        <button type="button" disabled={busy} onClick={confirm}>
          Delete guitar
        </button>
      </div>
    </Modal>
  );
}
