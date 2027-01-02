import type { ComponentProps } from 'react';

import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import {
  SoundProfilePreferenceActionContext,
  type SoundProfilePreferenceActionProps,
} from '@/components/sound-profile/sound-profile-filter-preferences';
import { UseSoundProfilePreferences } from '@/features/users/components/use-sound-profile-preferences';
import type { EntityRecord } from '@/types/entities';

function renderPreferenceAction(props: SoundProfilePreferenceActionProps) {
  return <UseSoundProfilePreferences {...props} />;
}

export function SearchDirectoryPage<T extends EntityRecord>(
  props: ComponentProps<typeof EntityDirectoryPage<T>>,
) {
  return (
    <SoundProfilePreferenceActionContext value={renderPreferenceAction}>
      <EntityDirectoryPage {...props} />
    </SoundProfilePreferenceActionContext>
  );
}
