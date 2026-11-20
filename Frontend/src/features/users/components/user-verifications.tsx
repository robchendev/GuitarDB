import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';

import { getUserQueryOptions } from '../api/get-user';

import { VerificationEditor } from './verification-editor';

export function UserVerifications() {
  const { username } = useParams();
  const member = useQuery(getUserQueryOptions(username));
  if (!username || username.length > 20)
    return <ErrorPanel error={new Error('Invalid username.')} />;
  if (member.isPending) return <p role="status">Loading user...</p>;
  if (member.isError)
    return (
      <ErrorPanel
        error={member.error}
        retry={() => {
          void member.refetch();
        }}
      />
    );
  return (
    <>
      <Link to="/admin/verifications">Verification Manager</Link>
      <VerificationEditor key={member.data.id} member={member.data} />
    </>
  );
}
