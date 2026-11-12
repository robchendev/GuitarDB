import { Link, useRouteError } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';

export default function RouteError() {
  const error = useRouteError();
  return (
    <main className="mainframe">
      <h1>Unable to display this page</h1>
      <ErrorPanel error={error} />
      <Link to="/guitars">All Guitars</Link>{' '}
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </main>
  );
}
