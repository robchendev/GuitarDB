import { z } from 'zod';

import { memberSchema } from './user';

export const verificationUserSchema = memberSchema.extend({
  directVerifications: z.number().int().nonnegative(),
  extendedVerifications: z.number().int().nonnegative(),
});

export const verificationTypeSchema = z.enum([
  'Guitar',
  'Brand',
  'Luthier',
  'Guitarist',
]);
export const verificationInputSchema = z
  .object({
    entityType: verificationTypeSchema,
    entityId: z.number().int().positive().max(2_147_483_647),
    extended: z.boolean(),
    linkedAccount: z.boolean(),
  })
  .refine(
    (input) =>
      !input.extended ||
      input.entityType === 'Brand' ||
      input.entityType === 'Luthier',
    {
      path: ['extended'],
      message: 'Only Brand and Luthier scopes can be extended.',
    },
  )
  .refine((input) => !input.linkedAccount || input.entityType === 'Guitarist', {
    path: ['linkedAccount'],
    message: 'Only Guitarist accounts can be linked.',
  });
export const verificationSchema = verificationInputSchema.safeExtend({
  name: z.string(),
  grantedAt: z.string(),
  ordinaryGrant: z.boolean(),
});
export type VerificationInput = z.infer<typeof verificationInputSchema>;

export const verificationRequestInputSchema = z.object({
  entityType: verificationTypeSchema,
  entityId: z.number().int().positive().max(2_147_483_647),
  proof: z
    .string()
    .trim()
    .min(1, 'Enter proof for admins to review.')
    .max(4000),
});
export type VerificationRequestInput = z.infer<
  typeof verificationRequestInputSchema
>;
export const verificationRequestSchema = verificationRequestInputSchema.extend({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
  username: z.string().nullable(),
  entityName: z.string(),
  createdAt: z.string(),
});
export const verificationVisibilitySchema = z.object({
  guitar: z.boolean(),
  brand: z.boolean(),
  luthier: z.boolean(),
  guitarist: z.boolean(),
});
export type VerificationVisibility = z.infer<
  typeof verificationVisibilitySchema
>;
