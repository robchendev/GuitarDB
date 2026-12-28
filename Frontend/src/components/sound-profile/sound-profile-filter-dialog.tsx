import {
  useEffect,
  useId,
  useRef,
  useContext,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';

import { Modal } from '@/components/ui/dialog/modal';
import fieldStyles from '@/components/ui/form/field.module.css';
import {
  SOUND_PROFILE_MAXIMUM,
  SOUND_PROFILE_MINIMUM,
  SOUND_PROFILE_SLIDER_STEP,
  type SoundProfileFilter,
} from '@/lib/sound-profile/filter';
import { soundProfileTraits } from '@/lib/sound-profile/traits';
import type { SoundProfileTrait } from '@/lib/sound-profile/values';

import {
  boundError,
  readSoundProfileFilterDraft,
  type SoundProfileFilterDraft,
  type TraitFilterDraft,
  applySoundProfilePreferences,
  createSoundProfileFilterDraft,
} from './sound-profile-filter-draft';
import { SoundProfilePreferenceActionContext } from './sound-profile-filter-preferences';
import { SoundProfileTraitRow } from './sound-profile-trait-row';
import styles from './sound-profile-filter-dialog.module.css';

export function SoundProfileFilterDialog({
  drafts,
  draftKey,
  filter: initialFilter,
  onApply,
  onClose,
  returnFocus,
}: {
  drafts: Map<string, SoundProfileFilterDraft>;
  draftKey: string;
  filter?: SoundProfileFilter;
  onApply: (filter: SoundProfileFilter) => void;
  onClose: (restoreFocus: boolean) => void;
  returnFocus?: RefObject<HTMLElement | null> | undefined;
}) {
  const [draft, setDraft] = useState(
    () => drafts.get(draftKey) ?? createSoundProfileFilterDraft(initialFilter),
  );
  function changeDraft(next: SoundProfileFilterDraft) {
    drafts.set(draftKey, next);
    setDraft(next);
  }
  const id = useId();
  const renderPreferenceAction = useContext(
    SoundProfilePreferenceActionContext,
  );
  const checkAll = useRef<HTMLInputElement>(null);
  const selected = soundProfileTraits.filter(
    ({ key }) => draft.rows[key].enabled,
  );
  const filter = readSoundProfileFilterDraft(draft);
  useEffect(() => {
    if (checkAll.current)
      checkAll.current.indeterminate =
        selected.length > 0 && selected.length < soundProfileTraits.length;
  }, [selected.length]);

  function changeRow(
    key: SoundProfileTrait,
    change: Partial<TraitFilterDraft>,
  ) {
    const rows = { ...draft.rows, [key]: { ...draft.rows[key], ...change } };
    changeDraft({ ...draft, rows });
  }

  return (
    <Modal
      title="Sound Profile"
      busy={false}
      onClose={onClose}
      className={styles.dialog}
      restoreFocusOnOutsideDismiss={false}
      returnFocus={returnFocus}
    >
      <div className={styles.editor}>
        <div className={styles.body}>
          <p>
            Sound profile filters search median ratings for Acoustic and
            Classical guitars.
          </p>
          <div className={styles.toolbar}>
            <label>
              <input
                ref={checkAll}
                type="checkbox"
                checked={selected.length === soundProfileTraits.length}
                onChange={(event) => {
                  const rows = { ...draft.rows };
                  for (const { key } of soundProfileTraits)
                    rows[key] = {
                      ...rows[key],
                      enabled: event.currentTarget.checked,
                    };
                  changeDraft({ ...draft, rows });
                }}
              />
              Check all
            </label>
            <button
              type="button"
              className={styles.operator}
              onClick={() =>
                changeDraft({
                  ...draft,
                  operator: draft.operator === 'and' ? 'or' : 'and',
                })
              }
            >
              {draft.operator.toUpperCase()}
            </button>
            {renderPreferenceAction?.({
              onUse: (values) =>
                changeDraft(applySoundProfilePreferences(draft, values)),
            })}
          </div>
          <div className={styles.rows}>
            <div className={styles.numericHeadings} aria-hidden="true">
              <span>Min.</span>
              <span>Max.</span>
            </div>
            {soundProfileTraits.map((trait) => {
              const { key } = trait;
              const row = draft.rows[key];
              const lowerError = row.enabled
                ? boundError(row.lower)
                : undefined;
              const upperError = row.enabled
                ? (boundError(row.upper) ??
                  (!lowerError && Number(row.lower) > Number(row.upper)
                    ? 'Must be at least Min.'
                    : undefined))
                : undefined;
              const numericalFields = [
                ['lower', 'Min.', lowerError],
                ['upper', 'Max.', upperError],
              ] as const;
              const lower = boundError(row.lower)
                ? SOUND_PROFILE_MINIMUM
                : Number(row.lower);
              const upper = boundError(row.upper)
                ? SOUND_PROFILE_MAXIMUM
                : Number(row.upper);
              const numericalControls = (
                <fieldset className={styles.numbers} disabled={!row.enabled}>
                  <legend className={styles.visuallyHidden}>
                    {trait.label} filter
                  </legend>
                  {numericalFields.map(([field, label, error]) => (
                    <label key={field}>
                      {field === 'upper' && (
                        <span
                          className={styles.rangeSeparator}
                          aria-hidden="true"
                        >
                          to
                        </span>
                      )}
                      <input
                        className={fieldStyles.input}
                        type="text"
                        inputMode="decimal"
                        aria-label={`${trait.label} ${label.toLowerCase()}`}
                        value={row[field]}
                        aria-invalid={error !== undefined}
                        aria-describedby={
                          error ? `${id}-${key}-${field}` : undefined
                        }
                        onChange={(event) =>
                          changeRow(key, { [field]: event.currentTarget.value })
                        }
                      />
                    </label>
                  ))}
                  {numericalFields.map(([field, label, error]) =>
                    error ? (
                      <span
                        key={field}
                        id={`${id}-${key}-${field}`}
                        className={styles.error}
                      >
                        {label}: {error}
                      </span>
                    ) : null,
                  )}
                </fieldset>
              );
              return (
                <div key={key} className={styles.row}>
                  <input
                    type="checkbox"
                    aria-label={`Filter ${trait.label}`}
                    checked={row.enabled}
                    onChange={(event) =>
                      changeRow(key, { enabled: event.currentTarget.checked })
                    }
                  />
                  <div className={styles.trait}>
                    <SoundProfileTraitRow
                      trait={trait}
                      action={numericalControls}
                    >
                      {({ labelId, hintId }) => (
                        <fieldset
                          disabled={!row.enabled}
                          className={styles.range}
                        >
                          <legend className={styles.visuallyHidden}>
                            {trait.label} range
                          </legend>
                          <div
                            className={styles.handles}
                            onPointerDown={(event) => {
                              if (
                                event.target !== event.currentTarget ||
                                event.button !== 0 ||
                                !row.enabled
                              )
                                return;
                              const inputs =
                                event.currentTarget.querySelectorAll('input');
                              const first = inputs[0]!;
                              const bounds = first.getBoundingClientRect();
                              const target = Number.parseFloat(
                                getComputedStyle(first).getPropertyValue(
                                  '--thumb-target-size',
                                ),
                              );
                              const position = Math.max(
                                0,
                                Math.min(
                                  1,
                                  (event.clientX - bounds.left - target / 2) /
                                    (bounds.width - target),
                                ),
                              );
                              const value =
                                SOUND_PROFILE_MINIMUM +
                                position *
                                  (SOUND_PROFILE_MAXIMUM -
                                    SOUND_PROFILE_MINIMUM);
                              const rounded = Number(
                                (
                                  Math.round(
                                    value / SOUND_PROFILE_SLIDER_STEP,
                                  ) * SOUND_PROFILE_SLIDER_STEP
                                ).toFixed(1),
                              );
                              const lowerDistance = Math.abs(value - lower);
                              const upperDistance = Math.abs(value - upper);
                              const moveLower =
                                lowerDistance < upperDistance ||
                                (lowerDistance === upperDistance &&
                                  value <= lower);
                              event.preventDefault();
                              changeRow(
                                key,
                                moveLower
                                  ? { lower: String(Math.min(rounded, upper)) }
                                  : { upper: String(Math.max(rounded, lower)) },
                              );
                              inputs[moveLower ? 0 : 1]!.focus();
                            }}
                            style={
                              {
                                '--range-lower': `${((lower - SOUND_PROFILE_MINIMUM) / (SOUND_PROFILE_MAXIMUM - SOUND_PROFILE_MINIMUM)) * 100}%`,
                                '--range-upper': `${((upper - SOUND_PROFILE_MINIMUM) / (SOUND_PROFILE_MAXIMUM - SOUND_PROFILE_MINIMUM)) * 100}%`,
                              } as CSSProperties
                            }
                          >
                            <input
                              type="range"
                              min={SOUND_PROFILE_MINIMUM}
                              max={SOUND_PROFILE_MAXIMUM}
                              step={SOUND_PROFILE_SLIDER_STEP}
                              value={lower}
                              aria-label={`${trait.label} min. range`}
                              aria-describedby={hintId}
                              onChange={(event) =>
                                changeRow(key, {
                                  lower: String(
                                    Math.min(
                                      Number(event.currentTarget.value),
                                      upper,
                                    ),
                                  ),
                                })
                              }
                            />
                            <input
                              type="range"
                              min={SOUND_PROFILE_MINIMUM}
                              max={SOUND_PROFILE_MAXIMUM}
                              step={SOUND_PROFILE_SLIDER_STEP}
                              value={upper}
                              aria-label={`${trait.label} max. range`}
                              aria-describedby={hintId}
                              onChange={(event) =>
                                changeRow(key, {
                                  upper: String(
                                    Math.max(
                                      Number(event.currentTarget.value),
                                      lower,
                                    ),
                                  ),
                                })
                              }
                            />
                          </div>
                          <div
                            className={styles.endpoints}
                            aria-labelledby={labelId}
                          >
                            <span>{trait.low} (-5)</span>
                            <span>{trait.high} (+5)</span>
                          </div>
                        </fieldset>
                      )}
                    </SoundProfileTraitRow>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className={styles.footer}>
          <button
            type="button"
            disabled={!filter}
            onClick={() => {
              if (filter) onApply(filter);
            }}
          >
            Apply
          </button>
        </div>
      </div>
    </Modal>
  );
}
