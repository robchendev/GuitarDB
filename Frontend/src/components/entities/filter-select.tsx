import type { ComponentProps } from 'react';
import { MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';

import styles from './filter-tree-search.module.css';

export function FilterSelect({
  className,
  ...props
}: ComponentProps<'select'>) {
  return (
    <span className={`${styles.selectControl} ${className ?? ''}`}>
      <select {...props} className={`${actions.secondary} ${styles.select}`} />
      <MdExpandMore className={styles.chevron} aria-hidden="true" />
    </span>
  );
}
