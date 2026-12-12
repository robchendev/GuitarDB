import { useState } from 'react';

import actions from '@/components/ui/actions.module.css';

import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';
import type { SoundProfileSummary as Summary } from '../types/sound-profile';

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
                  <span>
                    {aggregate.count}{' '}
                    {aggregate.count === 1 ? 'rating' : 'ratings'}
                  </span>
                </p>
              }
            >
              {({ labelId, hintId }) => (
                <>
                  <div
                    className={styles.aggregateBars}
                    data-two-sided={trait.twoSided || undefined}
                    role={value === null ? undefined : 'meter'}
                    aria-labelledby={value === null ? undefined : labelId}
                    aria-describedby={hintId}
                    aria-valuemin={
                      value === null ? undefined : trait.twoSided ? -5 : 0
                    }
                    aria-valuemax={
                      value === null ? undefined : trait.twoSided ? 5 : 10
                    }
                    aria-valuenow={value ?? undefined}
                    aria-valuetext={
                      value === null
                        ? undefined
                        : `${statistic} ${value.toFixed(1)}, ${low} to ${high}, ${aggregate.count} ratings`
                    }
                  >
                    {trait.twoSided ? (
                      <>
                        <span className={styles.aggregateHalf}>
                          <span
                            className={`${styles.aggregateFill} ${styles.negative}`}
                            style={{
                              width: `${value === null ? 0 : Math.max(0, -value) * 20}%`,
                            }}
                          />
                        </span>
                        <span className={styles.aggregateHalf}>
                          <span
                            className={styles.aggregateFill}
                            style={{
                              width: `${value === null ? 0 : Math.max(0, value) * 20}%`,
                            }}
                          />
                        </span>
                      </>
                    ) : (
                      <span
                        className={styles.aggregateFill}
                        style={{ width: `${value === null ? 0 : value * 10}%` }}
                      />
                    )}
                  </div>
                  <div className={styles.endpoints}>
                    <span>{low}</span>
                    <span>{high}</span>
                  </div>
                </>
              )}
            </SoundProfileTraitRow>
          );
        })}
      </div>
    </>
  );
}
