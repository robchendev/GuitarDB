import { useQuery } from '@tanstack/react-query';
import { useFormContext, useWatch } from 'react-hook-form';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';

import { guitarFieldLabels } from '../constants/field-labels';
import {
  guitarMaterialFields,
  isGuitarMaterialApplicable,
} from '../constants/material-fields';
import type { Values } from '../types/editor';
import type { Guitar } from '../types/guitar';

import { GuitarCatalogField } from './guitar-catalog-field';
import styles from './guitar-specifications.module.css';

const materialRows = guitarMaterialFields
  .filter((field) => field.options === 'materials')
  .map(({ key }) => ({
    key,
    constructionGrade: guitarMaterialFields.find(
      (field) => 'requires' in field && field.requires === `${key}Id`,
    ),
  }));

export function GuitarMaterials({
  initial,
  committedCorrection,
}: {
  initial: Guitar | null;
  committedCorrection: boolean;
}) {
  const { control, setValue } = useFormContext<Values>();
  const values = useWatch({ control });
  const result = useQuery(getSpecificationOptionsQueryOptions());
  return (
    <fieldset className={styles.specifications}>
      <legend>Materials</legend>
      <QueryFeedback query={result} loading="Loading material options..." />
      <div className={styles.materials}>
        {materialRows
          .filter(({ key }) =>
            isGuitarMaterialApplicable(key, values.guitarType),
          )
          .map(({ key, constructionGrade }) => (
            <div className={styles.materialRow} key={key}>
              <GuitarCatalogField
                name={`${key}Id`}
                label={guitarFieldLabels[key]}
                options={result.data?.materials ?? []}
                selected={initial?.[key] ?? null}
                disabled={!result.data || committedCorrection}
                onClear={() => {
                  if (constructionGrade)
                    setValue(`${constructionGrade.key}Id`, null, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                }}
              />
              {constructionGrade && (
                <GuitarCatalogField
                  name={`${constructionGrade.key}Id`}
                  label={guitarFieldLabels[constructionGrade.key]}
                  options={result.data?.[constructionGrade.options] ?? []}
                  selected={initial?.[constructionGrade.key] ?? null}
                  disabled={!result.data || committedCorrection}
                  requiresMaterial={values[`${key}Id`] == null}
                />
              )}
            </div>
          ))}
      </div>
    </fieldset>
  );
}
