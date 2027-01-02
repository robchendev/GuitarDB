import { useState } from 'react';
import { Link } from 'react-router';

import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeleteGuitar } from '@/features/guitars/api/delete-guitar';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { SoundProfiles } from '@/features/guitars/components/sound-profiles';
import { StoredSoundProfileVote } from '@/features/guitars/components/stored-sound-profile-vote';
import { isAcousticGuitar } from '@/features/guitars/types/specifications';
import type { SoundProfileDrafts } from '@/features/guitars/types/sound-profile';

export default function GuitarDetailsRoute() {
  // Keep account-scoped drafts through the query cache reset on session changes.
  const [drafts] = useState<SoundProfileDrafts>(() => new Map());
  return (
    <EntityDetails
      entity={guitarDefinition}
      action={(guitar) => (
        <>
          <Link to={`/guitars/${guitar.id}/reviews?write=1`}>
            Write a review
          </Link>
          <DeleteEntityAction
            key={guitar.id}
            entity={guitarDefinition}
            record={guitar}
            useDelete={useDeleteGuitar}
          />
        </>
      )}
    >
      {(guitar) =>
        isAcousticGuitar(guitar.guitarType) ? (
          <SoundProfiles
            key={guitar.id}
            guitarId={guitar.id}
            eligibleRevision={guitar.baseRevisionId}
            drafts={drafts}
          />
        ) : (
          <StoredSoundProfileVote key={guitar.id} guitarId={guitar.id} />
        )
      }
    </EntityDetails>
  );
}
