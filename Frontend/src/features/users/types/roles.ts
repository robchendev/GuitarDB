import { z } from 'zod';

import { memberSchema } from './user';

export const availableRoles = [
  'Normal',
  'Moderator',
  'Admin',
  'Trusted',
  'Verified',
] as const;

export const rolesSchema = z.array(z.enum(availableRoles));

export const adminUserSchema = memberSchema.extend({
  roles: z.array(z.string()),
});

export type AdminUser = z.infer<typeof adminUserSchema>;
