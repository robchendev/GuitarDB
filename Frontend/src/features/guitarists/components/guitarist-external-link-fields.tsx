import { useId, useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';

import actions from '@/components/ui/actions.module.css';
import { TextInput } from '@/components/ui/form/text-input';

import { guitaristFieldLabels } from '../constants/field-labels';
import type { Values } from '../types/editor';

import styles from './guitarist-external-links.module.css';

export function GuitaristExternalLinkFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<Values>();
  const websites = useFieldArray({ control, name: 'websites' });
  const platforms = useFieldArray({ control, name: 'platforms' });
  const hint = useId();
  const [announcement, setAnnouncement] = useState('');
  return (
    <>
      <fieldset className={styles.fields} aria-describedby={hint}>
        <legend>{guitaristFieldLabels.websites}</legend>
        <p id={hint}>
          Up to 10 websites, most relevant first. Use full HTTP or HTTPS URLs.
        </p>
        <ol>
          {websites.fields.map((field, index) => (
            <li key={field.id}>
              <TextInput
                label={`Website ${index + 1} URL`}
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
                <button
                  type="button"
                  className={actions.secondary}
                  aria-label={`Remove website ${index + 1}`}
                  onClick={() => websites.remove(index)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ol>
        {errors.websites?.root?.message && (
          <p role="alert">{errors.websites.root.message}</p>
        )}
        <button
          type="button"
          className={actions.secondary}
          disabled={websites.fields.length >= 10}
          onClick={() => websites.append({ url: '' })}
        >
          Add website ({websites.fields.length}/10)
        </button>
        <span role="status">{announcement}</span>
      </fieldset>
      <fieldset className={styles.fields}>
        <legend>{guitaristFieldLabels.platforms}</legend>
        <p>
          Up to 100 links. Enter the service name and its full HTTP or HTTPS
          URL. Any streaming service is supported.
        </p>
        <ol>
          {platforms.fields.map((field, index) => (
            <li key={field.id}>
              <TextInput
                label={`Platform ${index + 1} name`}
                maxLength={100}
                {...register(`platforms.${index}.platform`)}
                error={errors.platforms?.[index]?.platform?.message}
              />
              <TextInput
                label={`Platform ${index + 1} URL`}
                type="url"
                maxLength={2048}
                {...register(`platforms.${index}.url`)}
                error={errors.platforms?.[index]?.url?.message}
              />
              <div className={styles.controls}>
                <button
                  type="button"
                  className={actions.secondary}
                  aria-label={`Remove platform ${index + 1}`}
                  onClick={() => platforms.remove(index)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ol>
        {errors.platforms?.root?.message && (
          <p role="alert">{errors.platforms.root.message}</p>
        )}
        <button
          type="button"
          className={actions.secondary}
          disabled={platforms.fields.length >= 100}
          onClick={() => platforms.append({ platform: '', url: '' })}
        >
          Add platform ({platforms.fields.length}/100)
        </button>
      </fieldset>
    </>
  );
}
