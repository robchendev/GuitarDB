import { useId, useRef } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';

import { WebsiteLinkFields } from '@/components/entities/website-link-fields';
import actions from '@/components/ui/actions.module.css';
import { TextInput } from '@/components/ui/form/text-input';
import fieldStyles from '@/components/ui/form/field.module.css';
import { entityFieldHints } from '@/constants/entity-field-hints';

import { guitaristFieldLabels } from '../constants/field-labels';
import { streamingPlatforms } from '../constants/streaming-platforms';
import type { Values } from '../types/editor';

import styles from './guitarist-external-links.module.css';
import { StreamingPlatformIcon } from './streaming-platform-icon';

export function GuitaristExternalLinkFields() {
  const {
    control,
    register,
    setFocus,
    formState: { errors },
  } = useFormContext<Values>();
  const platforms = useFieldArray({ control, name: 'platforms' });
  const addPlatform = useRef<HTMLButtonElement>(null);
  const hint = useId();
  return (
    <>
      <WebsiteLinkFields
        label={guitaristFieldLabels.websites}
        hint={entityFieldHints.guitarist.websites}
      />
      <fieldset
        className={styles.fields}
        aria-describedby={
          entityFieldHints.guitarist.platforms ? `${hint}-platforms` : undefined
        }
      >
        <legend>{guitaristFieldLabels.platforms}</legend>
        {entityFieldHints.guitarist.platforms && (
          <p id={`${hint}-platforms`} className={fieldStyles.hint}>
            {entityFieldHints.guitarist.platforms}
          </p>
        )}
        <p>
          Up to 100 links. Choose a platform and enter its full HTTP or HTTPS
          URL. Use Other for services not listed.
        </p>
        <ul className={styles.entries}>
          {platforms.fields.map((entry, index) => (
            <li key={entry.id}>
              <div className={styles.entryHeader}>
                <label htmlFor={`${hint}-platform-${entry.id}`}>
                  Platform {index + 1}
                </label>
                <button
                  type="button"
                  className={actions.secondary}
                  aria-label={`Remove platform ${index + 1}`}
                  onClick={() => {
                    if (platforms.fields.length > 1)
                      setFocus(
                        `platforms.${index + 1 < platforms.fields.length ? index + 1 : index - 1}.platform`,
                      );
                    else addPlatform.current?.focus();
                    platforms.remove(index);
                  }}
                >
                  Remove
                </button>
              </div>
              <div className={styles.platformRow}>
                <Controller
                  control={control}
                  name={`platforms.${index}.platform`}
                  render={({ field, fieldState }) => (
                    <div className={fieldStyles.control}>
                      <div className={styles.platformSelect}>
                        <StreamingPlatformIcon platform={field.value} />
                        <select
                          {...field}
                          id={`${hint}-platform-${entry.id}`}
                          className={fieldStyles.input}
                          aria-label={`Platform ${index + 1} service`}
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error
                              ? `${hint}-platform-${index}-error`
                              : undefined
                          }
                        >
                          {streamingPlatforms.map((platform) => (
                            <option key={platform} value={platform}>
                              {platform}
                            </option>
                          ))}
                        </select>
                      </div>
                      {fieldState.error && (
                        <p id={`${hint}-platform-${index}-error`} role="alert">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
                <TextInput
                  label=""
                  aria-label={`Platform ${index + 1} URL`}
                  placeholder="https://"
                  type="url"
                  maxLength={2048}
                  {...register(`platforms.${index}.url`)}
                  error={errors.platforms?.[index]?.url?.message}
                />
              </div>
            </li>
          ))}
        </ul>
        {errors.platforms?.root?.message && (
          <p role="alert">{errors.platforms.root.message}</p>
        )}
        <button
          ref={addPlatform}
          type="button"
          className={actions.secondary}
          disabled={platforms.fields.length >= 100}
          onClick={() => platforms.append({ platform: 'Other', url: '' })}
        >
          Add platform ({platforms.fields.length}/100)
        </button>
      </fieldset>
    </>
  );
}
