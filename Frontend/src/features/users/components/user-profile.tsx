import { useOutletContext } from 'react-router';

import { EntityDetails } from '@/components/ui/details/entity-details';

import type { Member } from '../types/user';

import { PublicVerifications } from './public-verifications';

export function UserProfile() {
  const member = useOutletContext<Member>();
  return (
    <EntityDetails
      title={member.username ?? 'Username unavailable'}
      navigation={null}
      metadata={
        <>
          <dt>ID</dt>
          <dd>{member.id}</dd>
        </>
      }
    >
      <PublicVerifications key={member.id} userId={member.id} />
    </EntityDetails>
  );
}
