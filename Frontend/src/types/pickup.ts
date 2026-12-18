import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';

export const pickupTypeSchema = z.enum([
  'Piezo',
  'Transducer',
  'Magnetic',
  'Microphone',
  'Other',
]);

export const pickupExcerptSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  brand: relationshipOptionSchema.nullable(),
  type: pickupTypeSchema.nullable(),
});

export type PickupExcerpt = z.infer<typeof pickupExcerptSchema>;

export function pickupLabel(pickup: PickupExcerpt) {
  return `${pickup.brand ? `${pickup.brand.name} ` : ''}${pickup.name}${pickup.type ? ` (${pickup.type})` : ''}`;
}
