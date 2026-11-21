import { useRef } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router';

import actions from '@/components/ui/actions.module.css';
import { Modal } from '@/components/ui/dialog/modal';

export function DraftNavigationGuard({
  shouldBlock,
}: {
  shouldBlock: () => boolean;
}) {
  const blocker = useBlocker(() => shouldBlock());
  const stay = useRef<HTMLButtonElement>(null);
  useBeforeUnload((event) => {
    if (!shouldBlock()) return;
    event.preventDefault();
    event.returnValue = '';
  });
  if (blocker.state !== 'blocked') return null;
  return (
    <Modal
      title="Unsaved changes"
      busy={false}
      onClose={blocker.reset}
      initialFocus={stay}
    >
      <p>Stay to save a draft, or leave without saving your latest changes.</p>
      <div className={actions.bottomRow}>
        <button
          ref={stay}
          type="button"
          className={actions.secondary}
          onClick={blocker.reset}
        >
          Stay
        </button>
        <button
          type="button"
          className={actions.secondary}
          onClick={blocker.proceed}
        >
          Leave without saving
        </button>
      </div>
    </Modal>
  );
}
