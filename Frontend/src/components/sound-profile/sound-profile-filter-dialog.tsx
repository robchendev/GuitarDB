import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { MdLink, MdLinkOff } from 'react-icons/md';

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
  minimumAnswersError,
  readSoundProfileFilterDraft,
  type SoundProfileFilterDraft,
  type TraitFilterDraft,
} from './sound-profile-filter-draft';
import { SoundProfileTraitRow } from './sound-profile-trait-row';
import styles from './sound-profile-filter-dialog.module.css';

export function SoundProfileFilterDialog({
  draft,
  onChange,
  onApply,
  onClose,
  maximumLength,
}: {
  draft: SoundProfileFilterDraft;
  onChange: (draft: SoundProfileFilterDraft) => void;
  onApply: (filter: SoundProfileFilter) => void;
  onClose: (restoreFocus: boolean) => void;
  maximumLength: number;
}) {
  const id = useId();
  const checkAll = useRef<HTMLInputElement>(null);
  const selected = soundProfileTraits.filter(
    ({ key }) => draft.rows[key].enabled,
  );
  const filter = readSoundProfileFilterDraft(draft);
  const exceedsLimit =
    filter !== undefined &&
    JSON.stringify({ field: 'soundProfile', value: filter }).length >
      maximumLength;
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
    if (draft.linked && change.minimumAnswers !== undefined)
      for (const { key } of soundProfileTraits)
        rows[key] = { ...rows[key], minimumAnswers: change.minimumAnswers };
    onChange({ ...draft, rows });
  }

  return (
    <Modal
      title="Sound Profile"
      busy={false}
      onClose={onClose}
      className={styles.dialog}
    >
      <div className={styles.editor}>
        <p>
          Sound profile filters apply only to Acoustic and Classical guitars.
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
                onChange({ ...draft, rows });
              }}
            />
            Check all
          </label>
          <label>
            Combine traits
            <select
              value={draft.operator}
              onChange={(event) => {
                const operator = event.currentTarget.value;
                if (operator === 'and' || operator === 'or')
                  onChange({ ...draft, operator });
              }}
            >
              <option value="and">AND</option>
              <option value="or">OR</option>
            </select>
          </label>
        </div>
        <div className={styles.rows}>
          {soundProfileTraits.map((trait) => {
            const { key } = trait;
            const row = draft.rows[key];
            const lowerError = row.enabled ? boundError(row.lower) : undefined;
            const upperError = row.enabled
              ? (boundError(row.upper) ??
                (!lowerError && Number(row.lower) > Number(row.upper)
                  ? 'Upper bound must be greater than or equal to the lower bound.'
                  : undefined))
              : undefined;
            const countError = row.enabled
              ? minimumAnswersError(row.minimumAnswers)
              : undefined;
            const lower = boundError(row.lower)
              ? SOUND_PROFILE_MINIMUM
              : Number(row.lower);
            const upper = boundError(row.upper)
              ? SOUND_PROFILE_MAXIMUM
              : Number(row.upper);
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
                  <SoundProfileTraitRow trait={trait}>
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
                            aria-label={`${trait.label} lower range`}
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
                            aria-label={`${trait.label} upper range`}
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
                <fieldset className={styles.numbers} disabled={!row.enabled}>
                  <legend className={styles.visuallyHidden}>
                    {trait.label} bounds and minimum answers
                  </legend>
                  {(
                    [
                      ['lower', 'Lower bound', lowerError],
                      ['upper', 'Upper bound', upperError],
                      ['minimumAnswers', 'Minimum answers', countError],
                    ] as const
                  ).map(([field, label, error]) => (
                    <label key={field}>
                      {label}
                      <input
                        className={fieldStyles.input}
                        type="text"
                        inputMode={
                          field === 'minimumAnswers' ? 'numeric' : 'decimal'
                        }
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
                      {error && (
                        <span
                          id={`${id}-${key}-${field}`}
                          className={fieldStyles.error}
                        >
                          {error}
                        </span>
                      )}
                    </label>
                  ))}
                  <button
                    type="button"
                    aria-label={`${draft.linked ? 'Unlink' : 'Link'} ${trait.label} minimum answers`}
                    aria-pressed={draft.linked}
                    onClick={() => {
                      if (draft.linked) onChange({ ...draft, linked: false });
                      else {
                        const rows = { ...draft.rows };
                        for (const { key } of soundProfileTraits)
                          rows[key] = {
                            ...rows[key],
                            minimumAnswers: row.minimumAnswers,
                          };
                        onChange({ ...draft, linked: true, rows });
                      }
                    }}
                  >
                    {draft.linked ? (
                      <MdLink aria-hidden="true" />
                    ) : (
                      <MdLinkOff aria-hidden="true" />
                    )}
                  </button>
                </fieldset>
              </div>
            );
          })}
        </div>
        <div className={styles.footer}>
          {exceedsLimit && (
            <p role="alert" className={fieldStyles.error}>
              This filter exceeds the URL filter limit.
            </p>
          )}
          <button
            type="button"
            disabled={!filter || exceedsLimit}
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
