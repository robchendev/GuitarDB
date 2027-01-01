import { useId } from 'react';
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
import { isScalarCondition, hasNamedFieldValue } from './filter-editor-state';
import type { FilterScalarDraft } from './filter-editor-state';
import { FilterSelect } from './filter-select';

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
  nameAnchor,
  controlAnchor,
  activeAnchor,
  scalarDraft,
  onOpenName,
  onProfileOperator,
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
  nameAnchor: (element: HTMLElement | null) => void;
  controlAnchor: (element: HTMLElement | null) => void;
  activeAnchor: 'add' | 'field' | 'name' | undefined;
  scalarDraft: FilterScalarDraft | undefined;
  onOpenName: () => void;
  onProfileOperator: (operator: 'and' | 'or') => void;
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
  const named = hasNamedFieldValue(definition, condition);
  const feedbackId = useId();
  function button(name?: string, feedback?: string) {
    let caption = numeric ? filterComparisonLabels[comparison] : label;
    if (profile)
      caption = profile.value.traits
        .map((selected) => {
          const trait = soundProfileTraits.find(
            (trait) => trait.key === selected.trait,
          );
          return `${trait?.label}: ${formatSoundProfileFilterBound(selected.lower)} to ${formatSoundProfileFilterBound(selected.upper)}`;
        })
        .join('; ');
    else if (numeric && scalar)
      caption = `${scalar.comparison && scalar.comparison !== 'eq' && scalar.comparison !== 'ne' ? `${filterComparisonLabels[scalar.comparison]} ` : ''}${scalarDraft && !scalarDraft.error ? scalarDraft.value : scalar.value}`;
    else if (date && scalar) caption = String(scalar.value).slice(0, 10);
    else if (selection && selection.values.length > 1)
      caption = named
        ? `(${selection.values.length})`
        : `${label} (${selection.values.length})`;
    else if (definition.valueType !== 'boolean' && value !== null)
      caption = name ?? (showIds ? `#${value}` : label);
    const negated =
      excluded ||
      comparison === 'ne' ||
      selection?.excluded ||
      scalar?.comparison === 'ne' ||
      (definition.valueType === 'boolean' && scalar?.value === false);
    if (negated && (!numeric || scalar)) caption = `≠ ${caption}`;
    const accessible =
      named || numeric || !date ? `${label}: ${caption}` : caption;
    const error = !open ? (scalarDraft?.error ?? feedback) : feedback;
    const valueControl = (
      <div
        className={styles.filter}
        data-selected={removable || undefined}
        {...(!named
          ? {
              role: 'group',
              'aria-label': `${label} ${numeric ? 'comparison' : 'filter'}`,
              ref: controlAnchor,
            }
          : {})}
      >
        <button
          ref={
            named
              ? anchor
              : numeric
                ? anchor
                : (element) => {
                    anchor(element);
                    nameAnchor(element);
                  }
          }
          type="button"
          className={`${actions.secondary} ${styles.trigger}`}
          aria-label={accessible}
          aria-haspopup="dialog"
          aria-expanded={open && (!named || activeAnchor !== 'name')}
          aria-describedby={error ? feedbackId : undefined}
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
        {error && (
          <span id={feedbackId} className={styles.error} role="status">
            {error}
          </span>
        )}
      </div>
    );
    if (!named) return valueControl;
    return (
      <div
        ref={controlAnchor}
        className={`${styles.group} ${styles.inlineGroup} ${styles.namedField}`}
        role="group"
        aria-label={`${label} filter`}
        data-selected={removable || undefined}
      >
        <div className={styles.groupHeader}>
          <button
            ref={nameAnchor}
            type="button"
            className={`${actions.secondary} ${styles.trigger}`}
            aria-label={`${label} condition`}
            aria-haspopup="dialog"
            aria-expanded={open && activeAnchor === 'name'}
            onClick={onOpenName}
          >
            <span title={label}>{label}</span>
            <MdExpandMore className={styles.chevron} aria-hidden="true" />
          </button>
          {profile && (
            <FilterSelect
              className={styles.operator}
              aria-label={`${label} operator`}
              value={profile.value.operator}
              onChange={(event) => {
                const operator = event.currentTarget.value;
                if (operator === 'and' || operator === 'or')
                  onProfileOperator(operator);
              }}
            >
              <option value="and">AND</option>
              <option value="or">OR</option>
            </FilterSelect>
          )}
        </div>
        <div className={styles.inlineCriteria}>
          <div className={styles.inlineTail}>
            <div className={styles.criterion}>{valueControl}</div>
          </div>
        </div>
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
