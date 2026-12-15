import { z } from 'zod';

import { streamingPlatforms } from '../constants/streaming-platforms';

export const genderSchema = z
  .union([z.literal(1), z.literal(2), z.literal(3)])
  .nullable();
export const relationshipSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  startDate: z.iso.date().nullable().default(null),
  endDate: z.iso.date().nullable().default(null),
});
export const guitarLinkSchema = relationshipSchema.extend({
  isPrimary: z.boolean(),
  brand: z.string().nullable().optional(),
});
export const platformLinkSchema = z.object({
  platform: z.enum(streamingPlatforms),
  url: z.string(),
});

export const guitaristSummarySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export const guitaristSchema = guitaristSummarySchema.extend({
  baseRevisionId: z.number().int().positive().nullable().optional(),
  linkedUsername: z.string().optional(),
  gender: genderSchema,
  websites: z.string().array(),
  platforms: platformLinkSchema.array(),
  guitars: guitarLinkSchema.array(),
  brands: relationshipSchema.array(),
  luthiers: relationshipSchema.array(),
});

export type Guitarist = z.infer<typeof guitaristSchema>;
export type GuitaristSummary = z.infer<typeof guitaristSummarySchema>;
