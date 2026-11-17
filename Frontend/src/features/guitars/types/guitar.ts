import { z } from 'zod';

export const catalogExcerptSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});

export const guitarSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  brand: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  luthier: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
  guitarType: catalogExcerptSchema.nullable(),
  guitarBodyShape: catalogExcerptSchema.nullable(),
  guitarBracingType: catalogExcerptSchema.nullable(),
  numberOfStrings: z.number().int().positive().nullable(),
  numberOfFrets: z.number().int().nonnegative().nullable(),
  scaleLength: z.number().min(0.001).max(9999.999).nullable(),
  isLeftHanded: z.boolean().nullable(),
  weightGrams: z.number().int().positive().nullable(),
});

export type Guitar = z.infer<typeof guitarSchema>;

export type GuitarSearchParams = {
  page: number;
  pageSize: number;
  name: string;
};
