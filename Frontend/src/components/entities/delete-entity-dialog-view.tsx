import { ErrorPanel } from '@/components/errors/error-panel';
import { Modal } from '@/components/ui/dialog/modal';

import type { EntityFrame, EntityRecord } from '@/types/entities';

export function DeleteEntityDialogView({
  entity,
  record,
  busy,
  error,
  close,
  confirm,
}: {
  entity: Pick<EntityFrame, 'label'>;
  record: Pick<EntityRecord, 'name'>;
  busy: boolean;
  error?: unknown;
  close: () => void;
  confirm: () => void;
}) {
  const label = entity.label.toLowerCase();
  return (
    <Modal
      title={`Confirm deletion for "${record.name}"`}
      busy={busy}
      onClose={close}
    >
      <p>
        Delete this {label}? Its revision history will remain, but the {label}{' '}
        will no longer be listed.
      </p>
      {error !== undefined && <ErrorPanel error={error} />}
      <div>
        <button type="button" disabled={busy} onClick={confirm}>
          Delete {label}
        </button>
      </div>
    </Modal>
  );
}
