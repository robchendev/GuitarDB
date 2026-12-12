import styles from './sound-profiles.module.css';

export function SoundProfileBar({
  value,
  twoSided,
  labelId,
  hintId,
  valueText,
}: {
  value: number | null;
  twoSided: boolean;
  labelId: string;
  hintId?: string;
  valueText: string | undefined;
}) {
  return (
    <div
      className={styles.aggregateBars}
      data-two-sided={twoSided || undefined}
      aria-hidden={value === null || undefined}
      role={value === null ? undefined : 'meter'}
      aria-labelledby={value === null ? undefined : labelId}
      aria-describedby={hintId}
      aria-valuemin={value === null ? undefined : twoSided ? -5 : 0}
      aria-valuemax={value === null ? undefined : twoSided ? 5 : 10}
      aria-valuenow={value ?? undefined}
      aria-valuetext={value === null ? undefined : valueText}
    >
      {twoSided ? (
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
  );
}
