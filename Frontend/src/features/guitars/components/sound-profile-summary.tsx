import { useState } from 'react';

import { SoundProfileBar } from '@/components/sound-profile/sound-profile-bar';
import { SoundProfileTraitRow } from '@/components/sound-profile/sound-profile-trait-row';
import traitStyles from '@/components/sound-profile/sound-profile-traits.module.css';
import actions from '@/components/ui/actions.module.css';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '@/lib/sound-profile/traits';

import type { SoundProfileSummary as Summary } from '../types/sound-profile';

import styles from './sound-profiles.module.css';

export function SoundProfileSummary({ summary }: { summary: Summary }) {
  const [statistic, setStatistic] = useState<'average' | 'median'>('average');
  return (
    <>
      <div
        className={styles.actions}
        role="group"
        aria-label="Summary statistic"
      >
        {(['average', 'median'] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={actions.secondary}
            aria-pressed={statistic === value}
            onClick={() => setStatistic(value)}
          >
            {value === 'average' ? 'Average' : 'Median'}
          </button>
        ))}
      </div>
      <div className={traitStyles.summary} aria-live="polite">
        {soundProfileTraits.map((trait) => {
          const { key, low, high } = trait;
          const aggregate = summary[key];
          const countLabel = `${aggregate.count} ${aggregate.count === 1 ? 'rating' : 'ratings'}`;
          const storedValue = aggregate[statistic];
          const value =
            storedValue === null
              ? null
              : getSoundProfileDisplayValue(storedValue);
          return (
            <SoundProfileTraitRow
              key={key}
              trait={trait}
              action={
                <p className={traitStyles.summaryValue}>
                  <span>
                    {value === null ? 'No ratings' : value.toFixed(1)}
                  </span>
                  <span>{countLabel}</span>
                </p>
              }
            >
              {({ labelId, hintId }) => (
                <>
                  <span>{low}</span>
                  <SoundProfileBar
                    value={value}
                    labelId={labelId}
                    hintId={hintId}
                    valueText={
                      value === null
                        ? undefined
                        : `${statistic} ${value.toFixed(1)}, ${low} to ${high}, ${countLabel}`
                    }
                  />
                  <span>{high}</span>
                </>
              )}
            </SoundProfileTraitRow>
          );
        })}
      </div>
    </>
  );
}
