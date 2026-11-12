import { useSyncExternalStore } from 'react';

import {
  getServerDiagnostic,
  subscribeServerDiagnostics,
} from '@/stores/server-diagnostics';

import styles from './server-error.module.css';

export default function ServerError() {
  const error = useSyncExternalStore(
    subscribeServerDiagnostics,
    getServerDiagnostic,
  );
  return (
    <>
      <h4>Internal Server Error</h4>
      {error ? (
        <>
          <h5>Server Side Error: {error.message}</h5>
          <ol>
            <li>Open chrome dev tools and check the failing network request</li>
            <li>Examine the URL of the failing request</li>
            <li>
              Reproduce the error in postman - if you can, then the frontend is
              not to blame
            </li>
          </ol>
          <p>
            Stack trace: Check the first two lines - this tells you exactly
            which line of code caused the problem
          </p>
          <code className={styles.diagnostic}>
            {error.details ?? 'No stack trace was supplied by the server.'}
          </code>
        </>
      ) : (
        <p>
          No diagnostic is available in this tab. Reproduce the failing request
          to load its details.
        </p>
      )}
    </>
  );
}
