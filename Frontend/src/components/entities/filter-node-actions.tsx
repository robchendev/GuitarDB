import {
  MdDeleteOutline,
  MdSubdirectoryArrowLeft,
  MdSubdirectoryArrowRight,
} from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import styles from './filter-tree-search.module.css';

export type FilterActions = {
  canWrap: boolean;
  remove: () => string | null;
  wrap: () => string | null;
  unwrap?: () => string | null;
};

export function FilterNodeActions({
  label,
  actions: operations,
  onResult,
}: {
  label: string;
  actions: FilterActions;
  onResult: (error: string | null) => void;
}) {
  const unwrap = operations.unwrap;
  return (
    <span className={styles.branchActions}>
      {unwrap && (
        <button
          type="button"
          className={`${actions.secondary} ${styles.clear}`}
          aria-label={`Ungroup ${label} filter`}
          onClick={() => onResult(unwrap())}
        >
          <MdSubdirectoryArrowLeft aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        className={`${actions.secondary} ${styles.clear}`}
        aria-label={`Group ${label} filter`}
        disabled={!operations.canWrap}
        onClick={() => onResult(operations.wrap())}
      >
        <MdSubdirectoryArrowRight aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`${actions.secondary} ${styles.clear}`}
        aria-label={`Remove ${label} filter`}
        onClick={() => onResult(operations.remove())}
      >
        <MdDeleteOutline aria-hidden="true" />
      </button>
    </span>
  );
}
