import { z } from 'zod';

import { memberSchema } from './user';

export const availableRoles = ['Admin', 'Moderator'] as const;

export const rolesSchema = z.array(z.enum(availableRoles));

export const adminUserSchema = memberSchema.extend({
  roles: z.array(z.string()),
});

export type AdminUser = z.infer<typeof adminUserSchema>;
