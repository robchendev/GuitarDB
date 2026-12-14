import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';
import type { SoundProfileValues } from '../types/sound-profile';

import { SoundProfileBar } from './sound-profile-bar';
import { SoundProfileTraitRow } from './sound-profile-trait-row';
import styles from './sound-profiles.module.css';

export function ReviewSoundProfile({
  profile,
  author,
}: {
  profile: SoundProfileValues;
  author: string;
}) {
  if (!soundProfileTraits.some(({ key }) => profile[key] !== null)) return null;
  return (
    <section
      aria-label={`Sound profile by ${author}`}
      className={styles.summary}
    >
      {soundProfileTraits.map((trait) => {
        const stored = profile[trait.key];
        if (stored === null) return null;
        const value = getSoundProfileDisplayValue(stored);
        return (
          <SoundProfileTraitRow
            key={trait.key}
            trait={trait}
            action={<p className={styles.summaryValue}>{value}</p>}
          >
            {({ labelId, hintId }) => (
              <>
                <span>{trait.low}</span>
                <SoundProfileBar
                  value={value}
                  labelId={labelId}
                  hintId={hintId}
                  valueText={`${value}, ${trait.low} to ${trait.high}`}
                />
                <span>{trait.high}</span>
              </>
            )}
          </SoundProfileTraitRow>
        );
      })}
    </section>
  );
}
