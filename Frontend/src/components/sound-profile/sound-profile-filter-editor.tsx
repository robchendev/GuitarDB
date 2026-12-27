import { useState, type RefObject } from 'react';

import type { SoundProfileFilter } from '@/lib/sound-profile/filter';

import {
  createSoundProfileFilterDraft,
  type SoundProfileFilterDraft,
} from './sound-profile-filter-draft';
import { SoundProfileFilterDialog } from './sound-profile-filter-dialog';

export function SoundProfileFilterEditor({
  drafts,
  draftKey,
  filter,
  onApply,
  onClose,
  maximumLength,
  returnFocus,
}: {
  drafts: Map<string, SoundProfileFilterDraft>;
  draftKey: string;
  filter?: SoundProfileFilter;
  onApply: (filter: SoundProfileFilter) => void;
  onClose: (restoreFocus: boolean) => void;
  maximumLength: number;
  returnFocus?: RefObject<HTMLElement | null> | undefined;
}) {
  const [draft, setDraft] = useState(
    () => drafts.get(draftKey) ?? createSoundProfileFilterDraft(filter),
  );
  return (
    <SoundProfileFilterDialog
      draft={draft}
      onChange={(next) => {
        drafts.set(draftKey, next);
        setDraft(next);
      }}
      onApply={onApply}
      onClose={onClose}
      maximumLength={maximumLength}
      returnFocus={returnFocus}
    />
  );
}
