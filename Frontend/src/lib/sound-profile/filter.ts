import { z } from 'zod';

import type { SoundProfileTrait } from './values';
import { getSoundProfileDisplayValue, soundProfileTraits } from './traits';

export const SOUND_PROFILE_MINIMUM = -5;
export const SOUND_PROFILE_MAXIMUM = 5;
export const SOUND_PROFILE_SLIDER_STEP = 0.1;
export const SOUND_PROFILE_BOUND_PRECISION = 3;
export const MAXIMUM_ANSWER_COUNT = 2_147_483_647;
export const SOUND_PROFILE_PREFERENCE_RANGE = 1;

export function formatSoundProfileFilterBound(value: number) {
  return String(
    Number(
      getSoundProfileDisplayValue(value).toFixed(SOUND_PROFILE_BOUND_PRECISION),
    ),
  );
}

const boundSchema = z
  .number()
  .min(0)
  .max(10)
  .refine(
    (value) => Number(value.toFixed(SOUND_PROFILE_BOUND_PRECISION)) === value,
  );
const traitSchema = z
  .strictObject({
    trait: z.custom<SoundProfileTrait>((key) =>
      soundProfileTraits.some((trait) => trait.key === key),
    ),
    lower: boundSchema,
    upper: boundSchema,
    minimumAnswers: z.number().int().min(0).max(MAXIMUM_ANSWER_COUNT),
  })
  .refine((trait) => trait.lower <= trait.upper);

export const soundProfileFilterSchema = z
  .strictObject({
    operator: z.enum(['and', 'or']),
    traits: z.array(traitSchema).min(1).max(soundProfileTraits.length),
  })
  .refine(
    ({ traits }) =>
      new Set(traits.map(({ trait }) => trait)).size === traits.length,
  );

export type SoundProfileFilter = z.infer<typeof soundProfileFilterSchema>;
export type SoundProfileCondition = {
  field: 'soundProfile';
  value: SoundProfileFilter;
};

export function isSoundProfileCondition(item: {
  field: string;
  value: unknown;
}): item is SoundProfileCondition {
  return (
    item.field === 'soundProfile' &&
    typeof item.value === 'object' &&
    item.value !== null
  );
}
