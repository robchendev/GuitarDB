import { useId, useState, type ReactNode } from 'react';
import { MdInfoOutline } from 'react-icons/md';

import type { soundProfileTraits } from '@/lib/sound-profile/traits';

import styles from './sound-profile-traits.module.css';

export function SoundProfileTraitRow({
  trait,
  detail,
  action,
  children,
}: {
  trait: (typeof soundProfileTraits)[number];
  detail?: ReactNode;
  action?: ReactNode;
  children: (ids: { labelId: string; hintId: string }) => ReactNode;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const lastWordStart = trait.label.lastIndexOf(' ') + 1;
  return (
    <div className={styles.traitRow}>
      <div className={styles.traitLabel}>
        <button
          id={labelId}
          type="button"
          className={styles.hintToggle}
          aria-expanded={expanded}
          aria-controls={hintId}
          onClick={() => setExpanded((value) => !value)}
        >
          {trait.label.slice(0, lastWordStart)}
          <span className={styles.labelEnd}>
            {trait.label.slice(lastWordStart)}
            <MdInfoOutline aria-hidden="true" />
          </span>
        </button>
        {detail}
      </div>
      <div className={styles.traitScale}>{children({ labelId, hintId })}</div>
      {action}
      <p id={hintId} className={styles.traitHint} hidden={!expanded}>
        {trait.hint}
      </p>
    </div>
  );
}
