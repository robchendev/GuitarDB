import type { ReactNode } from 'react';

import styles from './entity-details.module.css';

export function EntityDetails({
  title,
  navigation,
  feedback,
  metadata,
  children,
}: {
  title: string | undefined;
  navigation: ReactNode;
  feedback?: ReactNode;
  metadata?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={styles.details}>
      <header className={styles.heading}>
        {title !== undefined && <h1>{title}</h1>}
        {navigation}
      </header>
      {feedback}
      {metadata && <dl className={styles.metadata}>{metadata}</dl>}
      {children && <section className={styles.content}>{children}</section>}
    </div>
  );
}
