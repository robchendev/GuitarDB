import type { getServerDiagnostic } from '@/stores/server-diagnostics';

import styles from './server-diagnostic-view.module.css';

export function ServerDiagnosticView({
  diagnostic: error,
}: {
  diagnostic: ReturnType<typeof getServerDiagnostic>;
}) {
  return (
    <section className={styles.page}>
      <h1>Internal Server Error</h1>
      {error ? (
        <>
          <h2>Server Side Error: {error.message}</h2>
          <p>
            Inspect the failing request in DevTools and reproduce it with an API
            client.
          </p>
          <pre
            className={styles.diagnostic}
            role="region"
            aria-label="Server stack trace"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Long traces need keyboard scrolling.
            tabIndex={0}
          >
            <code>
              {error.details ?? 'No stack trace was supplied by the server.'}
            </code>
          </pre>
        </>
      ) : (
        <p>
          No diagnostic in this tab. Reproduce the request to load its details.
        </p>
      )}
    </section>
  );
}
