import type { ComponentProps } from 'react';

import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import {
  SoundProfilePreferenceActionContext,
  type SoundProfilePreferenceActionProps,
} from '@/components/sound-profile/sound-profile-filter-preferences';
import { UseSoundProfilePreferences } from '@/features/users/components/use-sound-profile-preferences';
import type {
  EntityDiff,
  EntityRecord,
  EntityRevision,
} from '@/types/entities';

function renderPreferenceAction(props: SoundProfilePreferenceActionProps) {
  return <UseSoundProfilePreferences {...props} />;
}

export function SearchDirectoryPage<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
  DirectoryRecord extends EntityRecord = T,
>(props: ComponentProps<typeof EntityDirectoryPage<T, R, D, DirectoryRecord>>) {
  return (
    <SoundProfilePreferenceActionContext value={renderPreferenceAction}>
      <EntityDirectoryPage {...props} />
    </SoundProfilePreferenceActionContext>
  );
}
