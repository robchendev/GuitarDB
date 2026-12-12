import type { SoundProfileTrait } from '../types/sound-profile';

export const soundProfileTraits = [
  { key: 'tone', label: 'Tone', low: 'Warm', high: 'Bright' },
  { key: 'sustain', label: 'Sustain', low: 'Short', high: 'Long' },
  { key: 'attack', label: 'Attack', low: 'Soft', high: 'Sharp' },
  {
    key: 'noteSeparation',
    label: 'Note separation',
    low: 'Blended',
    high: 'Distinct',
  },
  { key: 'overtones', label: 'Overtones', low: 'Less', high: 'More' },
  { key: 'fullness', label: 'Fullness', low: 'Thin', high: 'Full' },
  { key: 'dynamicRange', label: 'Dynamic range', low: 'Narrow', high: 'Wide' },
  {
    key: 'acousticVolume',
    label: 'Acoustic volume',
    low: 'Quiet',
    high: 'Loud',
  },
] as const satisfies readonly {
  key: SoundProfileTrait;
  label: string;
  low: string;
  high: string;
}[];
