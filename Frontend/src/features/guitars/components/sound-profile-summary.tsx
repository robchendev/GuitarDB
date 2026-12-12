import { useId, useState } from 'react';

import actions from '@/components/ui/actions.module.css';

import { soundProfileTraits } from '../constants/sound-profile-traits';
import type { SoundProfileSummary as Summary } from '../types/sound-profile';

import styles from './sound-profiles.module.css';

export function SoundProfileSummary({ summary }: { summary: Summary }) {
  const id = useId();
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
      <dl className={styles.summary} aria-live="polite">
        {soundProfileTraits.map(({ key, label, low, high }) => {
          const aggregate = summary[key];
          const value = aggregate[statistic];
          return (
            <div key={key} className={styles.trait}>
              <dt id={`${id}-${key}`}>{label}</dt>
              <dd>
                <p>
                  {value === null ? 'No ratings' : value.toFixed(1)}
                  {' · '}
                  {aggregate.count}{' '}
                  {aggregate.count === 1 ? 'rating' : 'ratings'}
                </p>
                <div
                  className={styles.scale}
                  role={value === null ? undefined : 'meter'}
                  aria-labelledby={value === null ? undefined : `${id}-${key}`}
                  aria-valuemin={value === null ? undefined : -5}
                  aria-valuemax={value === null ? undefined : 5}
                  aria-valuenow={value ?? undefined}
                  aria-valuetext={
                    value === null
                      ? undefined
                      : `${statistic} ${value.toFixed(1)}, ${low} to ${high}, ${aggregate.count} ratings`
                  }
                >
                  {value !== null && (
                    <span
                      className={styles.marker}
                      style={{ left: `${((value + 5) / 10) * 100}%` }}
                    />
                  )}
                </div>
                <div className={styles.endpoints}>
                  <span>{low} (-5)</span>
                  <span>{high} (+5)</span>
                </div>
              </dd>
            </div>
          );
        })}
      </dl>
    </>
  );
}
