import { useId, useState, type ReactNode } from 'react';
import { MdInfoOutline } from 'react-icons/md';

import type { soundProfileTraits } from '../constants/sound-profile-traits';

import styles from './sound-profiles.module.css';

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
          {trait.label}
          <MdInfoOutline aria-hidden="true" />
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
