import { MdDeleteOutline, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import { filterComparisonLabels } from '@/config/filter-match-labels';
import { readFixedChoices } from '@/lib/entities/fixed-choice-filter';
import {
  isSoundProfileCondition,
  formatSoundProfileFilterBound,
} from '@/lib/sound-profile/filter';
import { soundProfileTraits } from '@/lib/sound-profile/traits';
import type {
  FilterComparison,
  FilterField,
  FilterGroup,
} from '@/types/entity-filters';

import styles from './filter-tree-search.module.css';
import { isScalarCondition } from './filter-editor-state';

export function FilterFieldControl({
  definition,
  condition,
  open,
  onOpen,
  onRemove,
  anchor,
  removable,
  comparison,
  excluded,
}: {
  definition: FilterField;
  condition: FilterGroup['items'][number] | null;
  open: boolean;
  onOpen: () => void;
  onRemove: () => void;
  anchor: (element: HTMLElement | null) => void;
  removable: boolean;
  comparison: FilterComparison;
  excluded: boolean;
}) {
  const { label, Options, showIds = true } = definition;
  const selection = condition
    ? readFixedChoices(condition, definition)
    : undefined;
  const scalar =
    condition && isScalarCondition(condition) ? condition : undefined;
  const profile =
    condition && 'field' in condition && isSoundProfileCondition(condition)
      ? condition
      : undefined;
  const value = selection?.values[0] ?? scalar?.value ?? null;
  const numeric =
    definition.valueType === 'number' || definition.valueType === 'integer';
  const date = definition.valueType === 'date';
  function button(name?: string, feedback?: string) {
    let caption = label;
    if (profile)
      caption = `Sound Profile (${profile.value.operator.toUpperCase()}): ${profile.value.traits
        .map((selected) => {
          const trait = soundProfileTraits.find(
            (trait) => trait.key === selected.trait,
          );
          return `${trait?.label}: ${formatSoundProfileFilterBound(selected.lower)} to ${formatSoundProfileFilterBound(selected.upper)}`;
        })
        .join('; ')}`;
    else if (numeric && scalar)
      caption = `${label}: ${scalar.comparison && scalar.comparison !== 'eq' && scalar.comparison !== 'ne' ? `${filterComparisonLabels[scalar.comparison]} ` : ''}${scalar.value}`;
    else if (date && scalar)
      caption = `${label}: ${String(scalar.value).slice(0, 10)}`;
    else if (selection && selection.values.length > 1)
      caption = `${label} (${selection.values.length})`;
    else if (definition.valueType !== 'boolean' && value !== null)
      caption = name ?? (showIds ? `#${value}` : label);
    if (
      definition.valueType === 'country' &&
      value !== null &&
      (!selection || selection.values.length === 1)
    )
      caption = `${label}: ${caption}`;
    const negated =
      excluded ||
      comparison === 'ne' ||
      selection?.excluded ||
      scalar?.comparison === 'ne' ||
      (definition.valueType === 'boolean' && scalar?.value === false);
    if (negated) caption = `≠ ${caption}`;
    const accessible =
      numeric ||
      date ||
      profile ||
      (definition.valueType === 'country' &&
        value !== null &&
        (!selection || selection.values.length === 1))
        ? caption
        : `${label}: ${caption}`;
    return (
      <div
        className={styles.filter}
        data-selected={removable || undefined}
        role="group"
        aria-label={`${label} filter`}
      >
        <button
          ref={anchor}
          type="button"
          className={`${actions.secondary} ${styles.trigger}`}
          aria-label={accessible}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={onOpen}
        >
          <span className={styles.choiceCaption} title={caption}>
            {caption}
          </span>
          <MdExpandMore className={styles.chevron} aria-hidden="true" />
        </button>
        {removable && (
          <button
            type="button"
            className={`${actions.secondary} ${styles.clear}`}
            aria-label={
              profile
                ? 'Clear Sound Profile filter'
                : `Clear ${label.toLowerCase()} filter`
            }
            onClick={onRemove}
          >
            <MdDeleteOutline aria-hidden="true" />
          </button>
        )}
        {feedback && (
          <span className={styles.error} role="status">
            {feedback}
          </span>
        )}
      </div>
    );
  }
  if (
    numeric ||
    date ||
    definition.valueType === 'boolean' ||
    definition.valueType === 'soundProfile'
  )
    return button();
  return (
    <Options
      open={false}
      query={definition.fixedChoices ? '' : null}
      value={value}
    >
      {({ name, results, selectedError, selectedResolved }) => {
        const missing =
          definition.fixedChoices && selection && selectedResolved
            ? selection.values.filter(
                (value) => !results?.some((result) => result.id === value),
              )
            : [];
        return button(
          name,
          selectedError?.message ??
            (value !== null && selectedResolved && !name
              ? `${label}${showIds ? ` #${missing.length ? missing.join(', #') : value}` : ''} was not found.`
              : undefined),
        );
      }}
    </Options>
  );
}
