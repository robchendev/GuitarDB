import { z } from 'zod';

import { passwordSchema, usernameSchema } from '@/lib/auth';

export const signInSchema = z.object({
  email: z.string(),
  username: z.string().min(1, 'Please enter a username'),
  password: z.string().min(1, 'Please enter a password'),
  confirmPassword: z.string(),
});

export const registerSchema = signInSchema
  .extend({
    email: z.email('Enter a valid email address.').max(254),
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please enter a confirm password'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match',
  });

export type AuthValues = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email('Enter a valid email address.').max(254),
});

export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((value) => value.newPassword === value.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Passwords must match',
  });
