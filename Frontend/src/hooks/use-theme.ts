import { useSyncExternalStore } from 'react';

export function useTheme() {
  const store = window.guitarDBTheme;
  if (!store) throw new Error('The early theme bootstrap did not load.');
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { ...snapshot, toggle: store.toggle };
}
