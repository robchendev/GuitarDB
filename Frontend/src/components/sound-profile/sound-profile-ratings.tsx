import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '@/lib/sound-profile/traits';
import type { SoundProfileValues } from '@/lib/sound-profile/values';

import { SoundProfileBar } from './sound-profile-bar';
import { SoundProfileTraitRow } from './sound-profile-trait-row';
import styles from './sound-profile-traits.module.css';

export function SoundProfileRatings({
  profile,
  label,
}: {
  profile: SoundProfileValues;
  label: string;
}) {
  if (!soundProfileTraits.some(({ key }) => profile[key] !== null)) return null;
  return (
    <section aria-label={label} className={styles.summary}>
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
