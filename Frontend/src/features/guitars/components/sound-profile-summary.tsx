import { useState } from 'react';

import actions from '@/components/ui/actions.module.css';

import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';
import type { SoundProfileSummary as Summary } from '../types/sound-profile';

import { SoundProfileBar } from './sound-profile-bar';
import { SoundProfileTraitRow } from './sound-profile-trait-row';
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
      <div className={styles.summary} aria-live="polite">
        {soundProfileTraits.map((trait) => {
          const { key, low, high } = trait;
          const aggregate = summary[key];
          const countLabel = `${aggregate.count} ${aggregate.count === 1 ? 'rating' : 'ratings'}`;
          const storedValue = aggregate[statistic];
          const value =
            storedValue === null
              ? null
              : getSoundProfileDisplayValue(storedValue, trait.twoSided);
          return (
            <SoundProfileTraitRow
              key={key}
              trait={trait}
              action={
                <p className={styles.summaryValue}>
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
                    twoSided={trait.twoSided}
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
