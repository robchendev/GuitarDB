import type { ReactNode } from 'react';

import styles from './entity-details.module.css';

export function EntityDetails({
  title,
  navigation,
  feedback,
  metadata,
  sections,
  children,
}: {
  title: string | undefined;
  navigation: ReactNode;
  feedback?: ReactNode;
  metadata?: ReactNode;
  sections?: { title: string; metadata: ReactNode }[] | undefined;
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
      {sections?.map((section) => (
        <section key={section.title} className={styles.section}>
          <h2>{section.title}</h2>
          <dl className={styles.metadata}>{section.metadata}</dl>
        </section>
      ))}
    </div>
  );
}
