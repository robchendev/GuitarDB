import { queryClient } from '@/lib/react-query';
import { guitarKeys } from './query-keys';

export const soundProfileKeys = {
  all: (guitarId: number) => ['sound-profiles', guitarId] as const,
  summary: (guitarId: number) =>
    [...soundProfileKeys.all(guitarId), 'summary'] as const,
  list: (guitarId: number, page: number) =>
    [
      ...soundProfileKeys.all(guitarId),
      'list',
      { page, pageSize: 10 },
    ] as const,
  mine: (guitarId: number, userId: number | undefined) =>
    [...soundProfileKeys.all(guitarId), 'mine', userId] as const,
  write: (guitarId: number, userId: number | undefined) =>
    [...soundProfileKeys.all(guitarId), 'write', userId] as const,
  reviewWrite: (guitarId: number, userId: number | undefined) =>
    [...soundProfileKeys.all(guitarId), 'review-write', userId] as const,
};

export function invalidateSoundProfiles(guitarId: number) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: soundProfileKeys.all(guitarId) }),
    queryClient.invalidateQueries({ queryKey: [...guitarKeys.all, 'list'] }),
  ]);
}
