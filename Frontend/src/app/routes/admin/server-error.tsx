import { useSyncExternalStore } from 'react';

import { ServerDiagnosticView } from '@/components/errors/server-diagnostic-view';
import {
  getServerDiagnostic,
  subscribeServerDiagnostics,
} from '@/stores/server-diagnostics';

export default function ServerError() {
  const error = useSyncExternalStore(
    subscribeServerDiagnostics,
    getServerDiagnostic,
  );
  return <ServerDiagnosticView diagnostic={error} />;
}
