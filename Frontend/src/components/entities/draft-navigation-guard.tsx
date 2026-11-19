import { useBeforeUnload, useBlocker } from 'react-router';

import actions from '@/components/ui/actions.module.css';

export function DraftNavigationGuard({
  shouldBlock,
}: {
  shouldBlock: () => boolean;
}) {
  const blocker = useBlocker(() => shouldBlock());
  useBeforeUnload((event) => {
    if (!shouldBlock()) return;
    event.preventDefault();
    event.returnValue = '';
  });
  if (blocker.state !== 'blocked') return null;
  return (
    <div role="alert">
      <p>
        Your latest changes have not been saved. Stay to save a draft, or leave
        without those changes.
      </p>
      <div className={actions.bottomRow}>
        <button
          type="button"
          className={actions.secondary}
          onClick={() => blocker.reset()}
        >
          Stay
        </button>
        <button
          type="button"
          className={actions.secondary}
          onClick={() => blocker.proceed()}
        >
          Leave without saving
        </button>
      </div>
    </div>
  );
}
