import { useState } from 'react';

import { Modal } from '@/components/ui/dialog/modal';
import actions from '@/components/ui/actions.module.css';

export function UserDangerMode({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => {
            if (event.target.checked) setConfirming(true);
            else onChange(false);
          }}
        />{' '}
        Danger mode
      </label>
      {confirming && (
        <Modal
          title="Enable danger mode?"
          busy={false}
          onClose={() => setConfirming(false)}
        >
          <p>This will enable dangerous role-editing controls. Are you sure?</p>
          <div className={actions.bottomRow}>
            <button type="button" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                onChange(true);
              }}
            >
              Enable danger mode
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
