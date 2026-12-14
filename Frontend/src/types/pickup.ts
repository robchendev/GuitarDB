import { z } from 'zod';

export const pickupTypeSchema = z.enum([
  'Piezo',
  'Transducer',
  'Magnetic',
  'Microphone',
  'Other',
]);

export const pickupExcerptSchema = z.object({
  id: z.number().int().positive(),
  maker: z.string(),
  name: z.string(),
  type: pickupTypeSchema,
});

export type PickupExcerpt = z.infer<typeof pickupExcerptSchema>;

export function pickupLabel(pickup: PickupExcerpt) {
  return `${pickup.maker} ${pickup.name} (${pickup.type})`;
}
