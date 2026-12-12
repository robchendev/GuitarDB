import { Link } from 'react-router';

import { EntityDetails } from '@/components/entities/entity-details';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDetailsRoute() {
  return (
    <EntityDetails
      entity={guitaristDefinition}
      action={(guitarist) => (
        <Link
          to={`/settings/authoritative-verification?type=Guitarist&id=${guitarist.id}`}
        >
          This is me!
        </Link>
      )}
    />
  );
}
