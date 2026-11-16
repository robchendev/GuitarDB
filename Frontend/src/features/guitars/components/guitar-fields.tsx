import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { TextInput } from '@/components/ui/form/text-input';
import { getLuthiersQueryOptions } from '@/lib/catalog/get-luthiers';

import type { Values } from '../types/editor';

export function GuitarFields() {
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
    const id = getValues('luthierId');
    return id === null ? null : { id, name: getValues('luthierSearch') };
  });
  const result = useQuery({
    ...getLuthiersQueryOptions(lookup ?? ''),
    enabled: lookup !== null,
  });
  return (
    <EntityLookup
      label="Luthier"
      plural="luthiers"
      buttonRef={button}
      input={
        <TextInput
          label="Luthier"
          {...register('luthierSearch')}
          error={errors.luthierSearch?.message}
        />
      }
      selected={selected}
      visible={lookup !== null}
      pending={result.isFetching}
      error={result.error}
      results={result.data}
      onSearch={() => {
        void trigger('luthierSearch').then((valid) => {
          if (valid) setLookup(getValues('luthierSearch'));
        });
      }}
      onAssign={(luthier) => {
        setSelected(luthier);
        setValue('luthierId', luthier.id, { shouldDirty: true });
        setValue('luthierSearch', luthier.name);
        setLookup(null);
        button.current?.focus();
      }}
    />
  );
}
