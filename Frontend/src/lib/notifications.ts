type Notification = { message: string; kind: 'success' | 'error' };
let notification: Notification | null = null;
const listeners = new Set<() => void>();
export function getNotification() {
  return notification;
}
export function subscribeNotifications(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function clearNotification() {
  notification = null;
  listeners.forEach((listener) => listener());
}
export function notify(
  message: string,
  kind: Notification['kind'] = 'success',
) {
  notification = { message, kind };
  listeners.forEach((listener) => listener());
}
