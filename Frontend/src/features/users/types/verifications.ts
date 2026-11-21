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
  );
export const verificationSchema = verificationInputSchema.safeExtend({
  name: z.string(),
  grantedAt: z.string(),
});
export type VerificationInput = z.infer<typeof verificationInputSchema>;
