import styles from './notation-error.module.css';

export function NotationError() {
  return (
    <p className={styles.error} role="alert">
      Invalid tab
    </p>
  );
}
