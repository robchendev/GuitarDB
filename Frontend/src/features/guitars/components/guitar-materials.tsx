import { useQuery } from '@tanstack/react-query';
import { useFormContext, useWatch } from 'react-hook-form';

import { QueryFeedback } from '@/components/entities/query-feedback';
import actions from '@/components/ui/actions.module.css';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';

import { guitarFieldLabels } from '../constants/field-labels';
import { guitarMaterialFields } from '../constants/material-fields';
import type { Values } from '../types/editor';
import type { Guitar } from '../types/guitar';

import { GuitarCatalogField } from './guitar-catalog-field';
import styles from './guitar-specifications.module.css';

export function GuitarMaterials({ initial }: { initial: Guitar | null }) {
  const { control, setValue } = useFormContext<Values>();
  const values = useWatch({ control });
  const result = useQuery(getSpecificationOptionsQueryOptions());
  return (
    <fieldset className={styles.specifications}>
      <legend>Materials</legend>
      <QueryFeedback query={result} loading="Loading material options..." />
      <div>
        <button
          type="button"
          className={actions.secondary}
          disabled={result.isFetching}
          onClick={() => void result.refetch()}
        >
          Refresh material options
        </button>
      </div>
      <div className={`${styles.fields} ${styles.materials}`}>
        {guitarMaterialFields.map((material) => (
          <GuitarCatalogField
            key={material.key}
            name={`${material.key}Id`}
            label={guitarFieldLabels[material.key]}
            options={result.data?.[material.options] ?? []}
            selected={initial?.[material.key] ?? null}
            disabled={
              !result.data ||
              ('requires' in material && values[material.requires] == null)
            }
            onClear={() => {
              const clearedField = `${material.key}Id`;
              for (const dependent of guitarMaterialFields) {
                if (
                  'requires' in dependent &&
                  dependent.requires === clearedField
                )
                  setValue(`${dependent.key}Id`, null, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
              }
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}
