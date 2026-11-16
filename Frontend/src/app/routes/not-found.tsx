import { useNavigate } from 'react-router';

import { PageFeedback } from '@/components/errors/page-feedback';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <PageFeedback
      title="Not Found"
      actions={
        <button type="button" onClick={() => void navigate('/')}>
          Return to Homepage
        </button>
      }
    />
  );
}
