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
          No diagnostic is available in this tab. Reproduce the failing request
          to load its details.
        </p>
      )}
    </section>
  );
}
