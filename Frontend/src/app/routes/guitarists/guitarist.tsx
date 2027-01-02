import { Link } from 'react-router';

import { EntityDetails } from '@/components/entities/entity-details';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDetailsRoute() {
  return (
    <EntityDetails
      entity={guitaristDefinition}
      action={(guitarist) => (
        <>
          {guitarist.linkedUsername && (
            <span>
              Linked account:{' '}
              <Link
                to={`/users/${encodeURIComponent(guitarist.linkedUsername)}`}
              >
                {guitarist.linkedUsername}
              </Link>{' '}
            </span>
          )}
          <Link to={`/settings/guitarist-link?id=${guitarist.id}`}>
            Is this you? Link your account
          </Link>
        </>
      )}
    />
  );
}
