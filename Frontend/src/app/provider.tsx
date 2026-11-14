import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { Notification } from '@/components/ui/notifications/notification';
import { useSessionSync } from '@/lib/auth';
import { queryClient } from '@/lib/react-query';

export function AppProvider({ children }: { children: ReactNode }) {
  useSessionSync();
  return (
    <QueryClientProvider client={queryClient}>
      <LoadingIndicator />
      {children}
      <Notification />
    </QueryClientProvider>
  );
}
