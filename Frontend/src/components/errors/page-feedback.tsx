import type { ReactNode } from 'react';

import styles from './page-feedback.module.css';

export function PageFeedback({
  title,
  children,
  actions,
}: {
  title: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section className={styles.page}>
      <h1>{title}</h1>
      {children}
      <div className={styles.actions}>{actions}</div>
    </section>
  );
}
