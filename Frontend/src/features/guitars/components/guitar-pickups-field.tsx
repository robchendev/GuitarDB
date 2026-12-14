import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useController } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { getPickupLookupQueryOptions } from '@/lib/entities/get-pickups';
import { pickupLabel } from '@/types/pickup';

import type { Values } from '../types/editor';

export function GuitarPickupsField() {
  const { field } = useController<Values, 'pickups'>({ name: 'pickups' });
  const [lookup, setLookup] = useState<string | null>(null);
  const result = useQuery({
    ...getPickupLookupQueryOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const pickups = field.value;
  const options = result.data?.map((pickup) => ({
    id: pickup.id,
    name: pickupLabel(pickup),
  }));
  return (
    <div>
      <EntityLookup
        label="Factory pickups"
        plural="pickups"
        placeholder="Search by maker or model..."
        selected={null}
        query={lookup}
        pending={result.isFetching}
        error={result.error}
        results={options}
        isOptionDisabled={(option) =>
          pickups.some(({ id }) => id === option.id)
        }
        onSearch={(search) => {
          if (search === lookup) void result.refetch();
          else setLookup(search);
        }}
        onSelect={(option) => {
          const pickup = result.data?.find(({ id }) => id === option?.id);
          if (pickup && !pickups.some(({ id }) => id === pickup.id))
            field.onChange([...pickups, pickup]);
          setLookup(null);
        }}
      />
      {pickups.length > 0 && (
        <ul aria-label="Selected factory pickups">
          {pickups.map((pickup) => (
            <li key={pickup.id}>
              {pickupLabel(pickup)}{' '}
              <button
                type="button"
                aria-label={`Remove ${pickupLabel(pickup)}`}
                onClick={() =>
                  field.onChange(pickups.filter(({ id }) => id !== pickup.id))
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
