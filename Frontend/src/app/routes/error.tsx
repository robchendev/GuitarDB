import { Link, useRouteError } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { PageFeedback } from '@/components/errors/page-feedback';

import styles from './root.module.css';

export default function RouteError() {
  const error = useRouteError();
  return (
    <main id="main-content" tabIndex={-1} className={styles.mainframe}>
      <PageFeedback
        title="Unable to display this page"
        actions={
          <>
            <Link to="/guitars">All Guitars</Link>
            <button type="button" onClick={() => window.location.reload()}>
              Reload
            </button>
          </>
        }
      >
        <ErrorPanel error={error} />
      </PageFeedback>
    </main>
  );
}
