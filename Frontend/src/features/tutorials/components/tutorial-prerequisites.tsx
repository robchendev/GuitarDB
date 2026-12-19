import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useController } from 'react-hook-form';
import { Link } from 'react-router';

import { EntityLookup } from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import { lookupLabel } from '@/utils/lookup';

import { getTutorialOptions } from '../api/get-tutorial-options';
import type { TutorialInput } from '../types/tutorial';

import styles from './tutorial-form.module.css';

export function TutorialPrerequisites({
  tutorialId,
}: {
  tutorialId: number | null;
}) {
  const { field, fieldState } = useController<TutorialInput, 'prerequisites'>({
    name: 'prerequisites',
  });
  const [lookup, setLookup] = useState<string | null>(null);
  const result = useQuery({
    ...getTutorialOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const selected = field.value;
  return (
    <fieldset>
      <legend>Prerequisites</legend>
      <EntityLookup
        label="Add prerequisite"
        plural="tutorials"
        selected={null}
        query={lookup}
        results={result.data}
        pending={result.isFetching}
        error={result.error}
        onSearch={(search) => {
          if (search === lookup) void result.refetch();
          else setLookup(search);
        }}
        onSelect={(option) => {
          if (
            option &&
            option.id !== tutorialId &&
            !selected.some(({ id }) => id === option.id)
          )
            field.onChange([...selected, option]);
          setLookup(null);
        }}
        name={field.name}
        selectRef={field.ref}
        onBlur={field.onBlur}
        fieldError={fieldState.error?.message}
        maxSearchLength={200}
        isOptionDisabled={(option) =>
          option.id === tutorialId ||
          selected.some(({ id }) => id === option.id)
        }
      />
      {selected.length > 0 && (
        <ul
          className={styles.prerequisiteList}
          aria-label="Selected prerequisites"
        >
          {selected.map((tutorial) => (
            <li key={tutorial.id}>
              <Link to={`/tutorials/${tutorial.id}`}>
                {lookupLabel(tutorial)}
              </Link>{' '}
              <button
                type="button"
                className={actions.secondary}
                aria-label={`Remove ${lookupLabel(tutorial)}`}
                onClick={() =>
                  field.onChange(
                    selected.filter(({ id }) => id !== tutorial.id),
                  )
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
