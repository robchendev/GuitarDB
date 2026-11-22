import { useEffect } from 'react';
import { useActionData, useNavigate } from 'react-router';

import { signOut } from '@/stores/session';

export default function SignOut() {
  const confirmed = useActionData() === true;
  const navigate = useNavigate();

  useEffect(() => {
    // Clear the session after the protected route has unmounted.
    if (confirmed) signOut();
    void navigate('/guitars', { replace: true });
  }, [confirmed, navigate]);

  return null;
}
