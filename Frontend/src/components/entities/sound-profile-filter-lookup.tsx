import { useState } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import { SoundProfileFilterEditor } from '@/components/sound-profile/sound-profile-filter-editor';
import actions from '@/components/ui/actions.module.css';
import type { SoundProfileCondition } from '@/lib/sound-profile/filter';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '@/lib/sound-profile/traits';

import type { FilterEditorState } from './filter-editor-state';
import styles from './filter-tree-search.module.css';

export function SoundProfileFilterLookup({
  condition,
  editor,
  onChange,
  maximumLength,
}: {
  condition: SoundProfileCondition;
  editor: FilterEditorState;
  onChange: (condition: SoundProfileCondition | null) => void;
  maximumLength: number;
}) {
  const [open, setOpen] = useState(false);
  const summary = `Sound Profile (${condition.value.operator.toUpperCase()}): ${condition.value.traits
    .map((selected) => {
      const trait = soundProfileTraits.find(
        ({ key }) => key === selected.trait,
      );
      return `${trait?.label}: ${getSoundProfileDisplayValue(selected.lower)} to ${getSoundProfileDisplayValue(selected.upper)}, minimum ${selected.minimumAnswers} answers`;
    })
    .join('; ')}`;
  return (
    <div className={styles.filter} data-selected>
      <button
        type="button"
        className={`${actions.secondary} ${styles.trigger}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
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
        <SoundProfileFilterEditor
          drafts={editor.drafts}
          draftKey={editor.id(condition)}
          filter={condition.value}
          maximumLength={maximumLength}
          onClose={() => setOpen(false)}
          onApply={(value) => {
            setOpen(false);
            onChange({ field: 'soundProfile', value });
          }}
        />
      )}
    </div>
  );
}
