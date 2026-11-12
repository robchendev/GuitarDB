import { useSyncExternalStore } from 'react';

import { getLoadingProgress, subscribeLoading } from '@/stores/loading';

import styles from './loading-indicator.module.css';

export function LoadingIndicator() {
  const progress = useSyncExternalStore(subscribeLoading, getLoadingProgress);
  return (
    <div
      className={styles.bar}
      role="progressbar"
      aria-label="Loading"
      aria-hidden={!progress.visible}
      style={{
        transform: `scaleX(${progress.value})`,
        opacity: progress.visible ? 1 : 0,
      }}
    />
  );
}
