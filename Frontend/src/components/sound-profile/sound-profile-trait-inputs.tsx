import { useId, type CSSProperties } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { MdRestartAlt } from 'react-icons/md';

import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '@/lib/sound-profile/traits';
import type {
  SoundProfileTrait,
  SoundProfileValues,
} from '@/lib/sound-profile/values';

import { SoundProfileTraitRow } from './sound-profile-trait-row';
import styles from './sound-profile-traits.module.css';

export function SoundProfileTraitInputs({
  control,
  disabled,
  onChange,
}: {
  control: Control<SoundProfileValues>;
  disabled?: boolean | undefined;
  onChange?: (trait: SoundProfileTrait) => void;
}) {
  const id = useId();
  return (
    <fieldset disabled={disabled} className={styles.traitInputs}>
      <legend className={styles.visuallyHidden}>Your trait ratings</legend>
      {soundProfileTraits.map((trait) => (
        <Controller
          key={trait.key}
          name={trait.key}
          control={control}
          render={({ field }) => {
            const change = (value: number | null) => {
              field.onChange(value);
              onChange?.(trait.key);
            };
            return (
              <SoundProfileTraitRow
                trait={trait}
                detail={
                  <output
                    className={styles.answer}
                    htmlFor={`${id}-${trait.key}`}
                  >
                    {field.value === null
                      ? 'Unanswered'
                      : getSoundProfileDisplayValue(field.value)}
                  </output>
                }
                action={
                  <button
                    className={styles.reset}
                    type="button"
                    aria-label={`Reset ${trait.label}`}
                    onClick={() => change(null)}
                  >
                    <MdRestartAlt aria-hidden="true" />
                  </button>
                }
              >
                {({ labelId, hintId }) => (
                  <>
                    <input
                      id={`${id}-${trait.key}`}
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      className={styles.slider}
                      style={
                        {
                          '--slider-position': `${(field.value ?? 5) * 10}%`,
                        } as CSSProperties
                      }
                      data-unanswered={field.value === null || undefined}
                      type="range"
                      min={-5}
                      max={5}
                      step={1}
                      value={getSoundProfileDisplayValue(field.value ?? 5)}
                      aria-labelledby={labelId}
                      aria-valuetext={
                        field.value === null
                          ? 'Unanswered'
                          : `${getSoundProfileDisplayValue(field.value)}, ${trait.low} to ${trait.high}`
                      }
                      aria-describedby={`${id}-${trait.key}-scale ${hintId}`}
                      onChange={(event) =>
                        change(Number(event.currentTarget.value) + 5)
                      }
                      onClick={(event) =>
                        change(Number(event.currentTarget.value) + 5)
                      }
                      onKeyDown={(event) => {
                        if (event.key === ' ') {
                          event.preventDefault();
                          change(Number(event.currentTarget.value) + 5);
                        }
                      }}
                    />
                    <div
                      className={styles.endpoints}
                      id={`${id}-${trait.key}-scale`}
                    >
                      <span>{trait.low} (-5)</span>
                      <span>{trait.high} (+5)</span>
                    </div>
                  </>
                )}
              </SoundProfileTraitRow>
            );
          }}
        />
      ))}
    </fieldset>
  );
}
