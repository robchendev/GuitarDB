import { useCallback, useRef, useState } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import {
  formatSoundProfileFilterBound,
  isSoundProfileCondition,
  type SoundProfileCondition,
} from '@/lib/sound-profile/filter';
import { soundProfileTraits } from '@/lib/sound-profile/traits';
import type { FilterField } from '@/types/entity-filters';

import type { FilterEditorState } from './filter-editor-state';
import styles from './filter-tree-search.module.css';
import { FilterFieldPicker } from './filter-field-picker';
import type { FilterActions } from './filter-node-actions';

export function SoundProfileFilterLookup({
  condition,
  definition,
  editor,
  onChange,
  actions: operations,
}: {
  condition: SoundProfileCondition;
  definition: FilterField;
  editor: FilterEditorState;
  onChange: (condition: SoundProfileCondition | null) => string | null;
  actions?: FilterActions;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const summary = `Sound Profile (${condition.value.operator.toUpperCase()}): ${condition.value.traits
    .map((selected) => {
      const trait = soundProfileTraits.find(
        ({ key }) => key === selected.trait,
      );
      return `${trait?.label}: ${formatSoundProfileFilterBound(selected.lower)} to ${formatSoundProfileFilterBound(selected.upper)}`;
    })
    .join('; ')}`;
  return (
    <div className={styles.filter} data-selected>
      <button
        ref={trigger}
        type="button"
        className={`${actions.secondary} ${styles.trigger}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span title={summary}>{summary}</span>
        <MdExpandMore aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`${actions.secondary} ${styles.clear}`}
        aria-label="Clear Sound Profile filter"
        onClick={() => onChange(null)}
      >
        <MdClose aria-hidden="true" />
      </button>
      {open && (
        <FilterFieldPicker
          editing={{ field: definition, condition }}
          {...(operations ? { actions: operations } : {})}
          trigger={trigger}
          editor={editor}
          draftKey={editor.id(condition)}
          onClose={close}
          onSelect={(next) => {
            if (!('field' in next) || !isSoundProfileCondition(next))
              throw new Error('Unsupported Sound Profile filter.');
            const error = onChange(next);
            if (!error) {
              setOpen(false);
              trigger.current?.focus();
            }
            return error;
          }}
        />
      )}
    </div>
  );
}
