import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';

export const stringSetExcerptSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  brand: relationshipOptionSchema.nullable(),
  wrapMaterial: z.string(),
  gauge: z.string(),
});

export type StringSetExcerpt = z.infer<typeof stringSetExcerptSchema>;

export function stringSetLabel({
  name,
  brand,
  wrapMaterial,
  gauge,
}: StringSetExcerpt) {
  const specification = [wrapMaterial, gauge].filter(Boolean).join(', ');
  return `${brand ? `${brand.name} ` : ''}${name}${specification ? ` (${specification})` : ''}`;
}
