import { useId, useRef, useState } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';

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
  const websites = useFieldArray({ control, name: 'websites' });
  const platforms = useFieldArray({ control, name: 'platforms' });
  const addWebsite = useRef<HTMLButtonElement>(null);
  const addPlatform = useRef<HTMLButtonElement>(null);
  const hint = useId();
  const [announcement, setAnnouncement] = useState('');
  return (
    <>
      <fieldset
        className={styles.fields}
        aria-describedby={
          entityFieldHints.guitarist.websites
            ? `${hint}-websites ${hint}`
            : hint
        }
      >
        <legend>{guitaristFieldLabels.websites}</legend>
        {entityFieldHints.guitarist.websites && (
          <p id={`${hint}-websites`} className={fieldStyles.hint}>
            {entityFieldHints.guitarist.websites}
          </p>
        )}
        <p id={hint}>
          Up to 10 websites, most relevant first. Use full HTTP or HTTPS URLs.
        </p>
        <ul className={styles.entries}>
          {websites.fields.map((field, index) => (
            <li key={field.id}>
              <div className={styles.entryHeader}>
                <label htmlFor={`${hint}-website-${field.id}`}>
                  Website {index + 1} URL
                </label>
                <button
                  type="button"
                  className={actions.secondary}
                  aria-label={`Remove website ${index + 1}`}
                  onClick={() => {
                    if (websites.fields.length > 1)
                      setFocus(
                        `websites.${index + 1 < websites.fields.length ? index + 1 : index - 1}.url`,
                      );
                    else addWebsite.current?.focus();
                    websites.remove(index);
                  }}
                >
                  Remove
                </button>
              </div>
              <TextInput
                id={`${hint}-website-${field.id}`}
                label=""
                aria-label={`Website ${index + 1} URL`}
                placeholder="https://"
                type="url"
                maxLength={2048}
                {...register(`websites.${index}.url`)}
                error={errors.websites?.[index]?.url?.message}
              />
              <div className={styles.controls}>
                <button
                  type="button"
                  className={actions.secondary}
                  disabled={index === 0}
                  aria-label={`Move website ${index + 1} up`}
                  onClick={() => {
                    websites.move(index, index - 1);
                    setAnnouncement(`Website moved to position ${index}.`);
                  }}
                >
                  Move up
                </button>
                <button
                  type="button"
                  className={actions.secondary}
                  disabled={index === websites.fields.length - 1}
                  aria-label={`Move website ${index + 1} down`}
                  onClick={() => {
                    websites.move(index, index + 1);
                    setAnnouncement(`Website moved to position ${index + 2}.`);
                  }}
                >
                  Move down
                </button>
              </div>
            </li>
          ))}
        </ul>
        {errors.websites?.root?.message && (
          <p role="alert">{errors.websites.root.message}</p>
        )}
        <button
          ref={addWebsite}
          type="button"
          className={actions.secondary}
          disabled={websites.fields.length >= 10}
          onClick={() => websites.append({ url: '' })}
        >
          Add website ({websites.fields.length}/10)
        </button>
        <span role="status">{announcement}</span>
      </fieldset>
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
          Up to 100 links. Choose a streaming platform and enter its full HTTP
          or HTTPS URL. Use Other for services not listed.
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
