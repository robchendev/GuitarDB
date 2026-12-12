import type { SoundProfileTrait } from '../types/sound-profile';

export const soundProfileTraits = [
  {
    key: 'tone',
    label: 'Tone',
    low: 'Warm',
    high: 'Bright',
    hint: 'Warm emphasizes lower frequencies; bright emphasizes higher frequencies.',
  },
  {
    key: 'sustain',
    label: 'Sustain',
    low: 'Short',
    high: 'Long',
    hint: 'How long a note rings after the string is plucked.',
  },
  {
    key: 'attack',
    label: 'Attack',
    low: 'Soft',
    high: 'Sharp',
    hint: 'How soft or sharp the start of a note sounds.',
  },
  {
    key: 'noteSeparation',
    label: 'Note separation',
    low: 'Blended',
    high: 'Distinct',
    hint: 'How clearly individual notes stand apart when played together.',
  },
  {
    key: 'overtones',
    label: 'Overtones',
    low: 'Less',
    high: 'More',
    hint: 'How much harmonic detail you hear above the main note.',
  },
  {
    key: 'fullness',
    label: 'Fullness',
    low: 'Thin',
    high: 'Full',
    hint: 'How thin or full the overall sound feels.',
  },
  {
    key: 'dynamicRange',
    label: 'Dynamic range',
    low: 'Narrow',
    high: 'Wide',
    hint: 'The difference in volume between light and strong playing.',
  },
  {
    key: 'acousticVolume',
    label: 'Acoustic volume',
    low: 'Quiet',
    high: 'Loud',
    hint: 'How quiet or loud the unplugged guitar sounds.',
  },
] as const satisfies readonly {
  key: SoundProfileTrait;
  label: string;
  low: string;
  high: string;
  hint: string;
}[];

export function getSoundProfileDisplayValue(value: number) {
  return value - 5;
}
