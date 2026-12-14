import { useState } from 'react';
import { Link } from 'react-router';

import { EntityDetails } from '@/components/entities/entity-details';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { SoundProfiles } from '@/features/guitars/components/sound-profiles';
import type { SoundProfileDrafts } from '@/features/guitars/types/sound-profile';

export default function GuitarDetailsRoute() {
  // Keep account-scoped drafts through the query cache reset on session changes.
  const [drafts] = useState<SoundProfileDrafts>(() => new Map());
  return (
    <EntityDetails
      entity={guitarDefinition}
      action={(guitar) => (
        <Link to={`/guitars/${guitar.id}/reviews?write=1`}>Write a review</Link>
      )}
    >
      {(guitar) => (
        <SoundProfiles key={guitar.id} guitarId={guitar.id} drafts={drafts} />
      )}
    </EntityDetails>
  );
}
