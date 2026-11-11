import { useEffect, useSyncExternalStore } from 'react';
import {
  clearNotification,
  getNotification,
  subscribeNotifications,
} from '../lib/notifications';

export function Notification() {
  const notice = useSyncExternalStore(subscribeNotifications, getNotification);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(clearNotification, 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  return (
    notice && (
      <div
        className={`notification ${notice.kind}`}
        role={notice.kind === 'error' ? 'alert' : 'status'}
      >
        <p>{notice.message}</p>
        <button
          type="button"
          onClick={clearNotification}
          aria-label="Dismiss notification"
        >
          Close
        </button>
      </div>
    )
  );
}
