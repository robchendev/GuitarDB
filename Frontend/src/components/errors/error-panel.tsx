import { errorMessage, isRateLimited } from '@/utils/errors';

import styles from './error-panel.module.css';

export function ErrorPanel({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const limited = isRateLimited(error);
  return (
    <div
      role={limited ? undefined : 'alert'}
      data-rate-limited={limited || undefined}
      className={styles.panel}
    >
      <p>
        {!limited && 'Error: '}
        {errorMessage(error)}
      </p>
      {retry && (
        <button type="button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
