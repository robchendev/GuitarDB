import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';

export const tunerMachineHeadExcerptSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  brand: relationshipOptionSchema.nullable(),
});

export type TunerMachineHeadExcerpt = z.infer<
  typeof tunerMachineHeadExcerptSchema
>;

export function tunerMachineHeadLabel({
  name,
  brand,
}: TunerMachineHeadExcerpt) {
  return `${brand ? `${brand.name} ` : ''}${name}`;
}
