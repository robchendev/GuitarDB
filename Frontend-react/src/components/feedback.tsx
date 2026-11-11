import { Link } from 'react-router';
import { errorMessage } from '../lib/errors';

export function ErrorPanel({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  return (
    <div role="alert" className="error-panel">
      <p>{errorMessage(error)}</p>
      {retry && (
        <button type="button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function NotFound() {
  return (
    <>
      <h1>Page Not Found</h1>
      <p>This React route does not exist.</p>
      <Link to="/guitars">All Guitars</Link>
    </>
  );
}
