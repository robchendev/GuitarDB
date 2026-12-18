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
  const specification = [wrapMaterial, gauge].filter(Boolean).join(', ');
  return `${brand ? `${brand.name} ` : ''}${name}${specification ? ` (${specification})` : ''}`;
}
