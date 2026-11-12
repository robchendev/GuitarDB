import { useNavigate } from 'react-router';

export default function NotFound() {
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
