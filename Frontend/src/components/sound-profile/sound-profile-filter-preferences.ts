import { createContext, type ReactNode } from 'react';

import type { SoundProfileValues } from '@/lib/sound-profile/values';

export type SoundProfilePreferenceActionProps = {
  onUse: (values: SoundProfileValues) => void;
};

export const SoundProfilePreferenceActionContext = createContext<
  ((props: SoundProfilePreferenceActionProps) => ReactNode) | null
>(null);
