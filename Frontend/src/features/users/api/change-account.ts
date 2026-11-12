import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import {
  assertCurrentSession,
  getSession,
  setCurrentUser,
} from '@/stores/session';
import { userSchema } from '@/types/auth';

import type { PasswordInput, UsernameInput } from '../types/account';

export function useChangeAccount<T extends UsernameInput | PasswordInput>(
  action: 'change-username' | 'change-password',
) {
  return useMutation({
    mutationFn: async (input: T) => {
      const token = getSession().user?.token;
      const { data } = await request(`account/${action}`, userSchema, {
        method: 'POST',
        body: JSON.stringify(input),
      });
      assertCurrentSession(token);
      setCurrentUser(data);
    },
  });
}
