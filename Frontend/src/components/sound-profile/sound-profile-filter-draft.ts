import { DEFAULT_SOUND_PROFILE_MINIMUM_ANSWERS } from '@/config/constants';
import {
  MAXIMUM_ANSWER_COUNT,
  SOUND_PROFILE_BOUND_PRECISION,
  SOUND_PROFILE_MINIMUM,
  SOUND_PROFILE_MAXIMUM,
  type SoundProfileFilter,
} from '@/lib/sound-profile/filter';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '@/lib/sound-profile/traits';
import type { SoundProfileTrait } from '@/lib/sound-profile/values';

export type TraitFilterDraft = {
  enabled: boolean;
  lower: string;
  upper: string;
  minimumAnswers: string;
};
export type SoundProfileFilterDraft = {
  operator: 'and' | 'or';
  linked: boolean;
  rows: Record<SoundProfileTrait, TraitFilterDraft>;
};

export function createSoundProfileFilterDraft(
  filter?: SoundProfileFilter,
): SoundProfileFilterDraft {
  const firstMinimum =
    filter?.traits[0]?.minimumAnswers ?? DEFAULT_SOUND_PROFILE_MINIMUM_ANSWERS;
  const rows = {} as Record<SoundProfileTrait, TraitFilterDraft>;
  for (const { key } of soundProfileTraits) {
    const selected = filter?.traits.find(({ trait }) => trait === key);
    rows[key] = {
      enabled: selected !== undefined,
      lower: selected
        ? String(
            Number(
              getSoundProfileDisplayValue(selected.lower).toFixed(
                SOUND_PROFILE_BOUND_PRECISION,
              ),
            ),
          )
        : String(SOUND_PROFILE_MINIMUM),
      upper: selected
        ? String(
            Number(
              getSoundProfileDisplayValue(selected.upper).toFixed(
                SOUND_PROFILE_BOUND_PRECISION,
              ),
            ),
          )
        : String(SOUND_PROFILE_MAXIMUM),
      minimumAnswers: String(selected?.minimumAnswers ?? firstMinimum),
    };
  }
  return {
    operator: filter?.operator ?? 'and',
    linked:
      filter?.traits.every(
        ({ minimumAnswers }) => minimumAnswers === firstMinimum,
      ) ?? true,
    rows,
  };
}

export function boundError(value: string): string | undefined {
  if (
    !/^-?\d+(?:\.\d{1,3})?$/.test(value) ||
    Number(value) < SOUND_PROFILE_MINIMUM ||
    Number(value) > SOUND_PROFILE_MAXIMUM
  )
    return 'Enter a number from -5 to 5 with up to three decimal places.';
  return undefined;
}

export function minimumAnswersError(value: string): string | undefined {
  if (!/^\d+$/.test(value) || Number(value) > MAXIMUM_ANSWER_COUNT)
    return 'Enter a nonnegative whole number up to 2147483647.';
  return undefined;
}

export function readSoundProfileFilterDraft(
  draft: SoundProfileFilterDraft,
): SoundProfileFilter | undefined {
  const traits: SoundProfileFilter['traits'] = [];
  for (const { key } of soundProfileTraits) {
    const row = draft.rows[key];
    if (!row.enabled) continue;
    if (
      boundError(row.lower) ||
      boundError(row.upper) ||
      minimumAnswersError(row.minimumAnswers) ||
      Number(row.lower) > Number(row.upper)
    )
      return undefined;
    traits.push({
      trait: key,
      lower: Number(
        (Number(row.lower) - SOUND_PROFILE_MINIMUM).toFixed(
          SOUND_PROFILE_BOUND_PRECISION,
        ),
      ),
      upper: Number(
        (Number(row.upper) - SOUND_PROFILE_MINIMUM).toFixed(
          SOUND_PROFILE_BOUND_PRECISION,
        ),
      ),
      minimumAnswers: Number(row.minimumAnswers),
    });
  }
  return traits.length ? { operator: draft.operator, traits } : undefined;
}
