import { useMutation } from '@tanstack/react-query';
import { request } from '../../lib/api';
import {
  assertCurrentSession,
  getSession,
  setCurrentUser,
  userSchema,
} from '../../lib/session';

export type UsernameInput = { newUsername: string; password: string };

export type PasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};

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
