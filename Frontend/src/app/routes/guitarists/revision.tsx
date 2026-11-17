import { useParams } from 'react-router';

import { EntityRevision } from '@/components/entities/entity-revision';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';
import { GuitaristDuplicateCandidates } from '@/features/guitarists/components/guitarist-duplicate-candidates';

export default function GuitaristRevisionPageRoute() {
  const { revisionId1 } = useParams();
  return (
    <>
      <EntityRevision entity={guitaristDefinition} />
      <GuitaristDuplicateCandidates key={revisionId1} />
    </>
  );
}
