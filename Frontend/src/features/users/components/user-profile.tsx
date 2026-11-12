import { useOutletContext } from 'react-router';

import type { Member } from '../types/user';

export function UserProfile() {
  const member = useOutletContext<Member>();
  return (
    <>
      <h1>{member.username ?? 'Username unavailable'}</h1>
      <p>ID: {member.id}</p>
    </>
  );
}
