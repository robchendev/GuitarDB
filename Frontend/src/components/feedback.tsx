import { useNavigate } from 'react-router';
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
      <p>Error: {errorMessage(error)}</p>
      {retry && (
        <button type="button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function NotFound() {
  const navigate = useNavigate();
  return (
    <>
      <h1>Not Found</h1>
      <button type="button" onClick={() => void navigate('/')}>
        Return to Homepage
      </button>
    </>
  );
}
