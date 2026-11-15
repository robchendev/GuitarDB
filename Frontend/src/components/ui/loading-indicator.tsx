import { useSyncExternalStore } from 'react';

import { Z_INDEX_RECORD } from '@/config/z-index-record';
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
        zIndex: Z_INDEX_RECORD.feedback,
        transform: `scaleX(${progress.value})`,
        opacity: progress.visible ? 1 : 0,
      }}
    />
  );
}
