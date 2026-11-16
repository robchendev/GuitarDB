import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { TextInput } from '@/components/ui/form/text-input';
import { getBrandsQueryOptions } from '@/lib/catalog/get-brands';

import type { Values } from '../types/editor';

export function GuitarBrandField() {
  const {
    register,
    trigger,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<Values>();
  const button = useRef<HTMLButtonElement>(null);
  const [lookup, setLookup] = useState<string | null>(null);
  const [selected, setSelected] = useState(() => {
    const id = getValues('brandId');
    return id === null ? null : { id, name: getValues('brandSearch') };
  });
  const result = useQuery({
    ...getBrandsQueryOptions(lookup ?? ''),
    enabled: lookup !== null,
  });
  return (
    <EntityLookup
      label="Brand"
      plural="brands"
      buttonRef={button}
      input={
        <TextInput
          label="Brand"
          {...register('brandSearch')}
          error={errors.brandSearch?.message}
        />
      }
      selected={selected}
      visible={lookup !== null}
      pending={result.isFetching}
      error={result.error}
      results={result.data}
      onSearch={() => {
        void trigger('brandSearch').then((valid) => {
          if (valid) setLookup(getValues('brandSearch'));
        });
      }}
      onAssign={(brand) => {
        setSelected(brand);
        setValue('brandId', brand.id, { shouldDirty: true });
        setValue('brandSearch', brand.name);
        setLookup(null);
        button.current?.focus();
      }}
      onClear={() => {
        setSelected(null);
        setValue('brandId', null, { shouldDirty: true });
        setValue('brandSearch', '');
        setLookup(null);
        button.current?.focus();
      }}
    />
  );
}
