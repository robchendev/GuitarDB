import styles from './sound-profile-traits.module.css';

export function SoundProfileBar({
  value,
  labelId,
  hintId,
  valueText,
}: {
  value: number | null;
  labelId: string;
  hintId?: string;
  valueText: string | undefined;
}) {
  return (
    <div
      className={styles.aggregateBars}
      aria-hidden={value === null || undefined}
      role={value === null ? undefined : 'meter'}
      aria-labelledby={value === null ? undefined : labelId}
      aria-describedby={hintId}
      aria-valuemin={value === null ? undefined : -5}
      aria-valuemax={value === null ? undefined : 5}
      aria-valuenow={value ?? undefined}
      aria-valuetext={value === null ? undefined : valueText}
    >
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
    </div>
  );
}
