import { useId, useRef, useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';

import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import { TextInput } from '@/components/ui/form/text-input';
import { MAX_EXTERNAL_URL_LENGTH, MAX_WEBSITES } from '@/utils/external-link';

import styles from './website-links.module.css';

type WebsiteFormValues = {
  websites: { url: string }[];
};

export function WebsiteLinkFields({
  label,
  hint,
}: {
  label: string;
  hint?: string;
}) {
  const {
    control,
    register,
    setFocus,
    formState: { errors },
  } = useFormContext<WebsiteFormValues>();
  const websites = useFieldArray({ control, name: 'websites' });
  const addWebsite = useRef<HTMLButtonElement>(null);
  const hintId = useId();
  const [announcement, setAnnouncement] = useState('');
  return (
    <fieldset
      className={styles.fields}
      aria-describedby={hint ? `${hintId}-websites ${hintId}` : hintId}
    >
      <legend>{label}</legend>
      {hint && (
        <p id={`${hintId}-websites`} className={fieldStyles.hint}>
          {hint}
        </p>
      )}
      <p id={hintId}>
        Up to {MAX_WEBSITES} websites, most relevant first. Use full HTTP or
        HTTPS URLs.
      </p>
      <ul className={styles.entries}>
        {websites.fields.map((field, index) => (
          <li key={field.id}>
            <div className={styles.entryHeader}>
              <label htmlFor={`${hintId}-website-${field.id}`}>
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
              id={`${hintId}-website-${field.id}`}
              label=""
              aria-label={`Website ${index + 1} URL`}
              placeholder="https://"
              type="url"
              maxLength={MAX_EXTERNAL_URL_LENGTH}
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
        disabled={websites.fields.length >= MAX_WEBSITES}
        onClick={() => websites.append({ url: '' })}
      >
        Add website ({websites.fields.length}/{MAX_WEBSITES})
      </button>
      <span role="status">{announcement}</span>
    </fieldset>
  );
}
