import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';

export const stringSetExcerptSchema = z.object({
  id: z.number().int().positive(),
  brand: relationshipOptionSchema.nullable(),
  name: z.string(),
  wrapMaterial: z.string(),
  gauge: z.string(),
});

export type StringSetExcerpt = z.infer<typeof stringSetExcerptSchema>;

export function stringSetLabel({
  brand,
  name,
  wrapMaterial,
  gauge,
}: StringSetExcerpt) {
  return `${brand ? `${brand.name} ` : ''}${name} (${wrapMaterial}, ${gauge})`;
}
