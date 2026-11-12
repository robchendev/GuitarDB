import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { Notification } from '@/components/ui/notifications/notification';
import { useAuth, useSessionSync } from '@/lib/auth';
import { queryClient } from '@/lib/react-query';

import styles from './provider.module.css';

export function AppProvider({ children }: { children: ReactNode }) {
  useSessionSync();
  const { notice } = useAuth();
  return (
    <QueryClientProvider client={queryClient}>
      <LoadingIndicator />
      {notice && (
        <p className={styles.sessionNotice} role="alert">
          {notice}
        </p>
      )}
      {children}
      <Notification />
    </QueryClientProvider>
  );
}
