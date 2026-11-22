import { z } from 'zod';

export type Credentials = {
  username: string;
  password: string;
  confirmPassword?: string;
  verification?: string;
};

export const userSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  token: z.string().min(1),
});

export type User = z.infer<typeof userSchema>;

export type Session = {
  user: User | null;
  roles: string[];
  expiresAt: number;
  signInAgainFor: number | null;
};
