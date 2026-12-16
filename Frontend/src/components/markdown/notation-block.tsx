import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/lib/auth';

import { getNotation } from './notation-api';
import { NotationView } from './notation-view';
import {
  defaultNotationOptions,
  type NotationOptions,
} from './notation-options';

export function NotationBlock({
  id,
  options = defaultNotationOptions,
  onOptionsChange,
}: {
  id: string;
  options?: NotationOptions;
  onOptionsChange?: ((options: NotationOptions) => void) | undefined;
}) {
  const { user } = useAuth();
  const score = useQuery({
    queryKey: ['notation', id, user?.id ?? null],
    queryFn: ({ signal }) => getNotation(id, signal),
    staleTime: Infinity,
    retry: false,
  });
  if (score.isPending) return <p role="status">Loading notation...</p>;
  if (score.error) return <p role="alert">{score.error.message}</p>;
  return (
    <NotationView
      key={id}
      notation={score.data}
      options={options}
      onOptionsChange={onOptionsChange}
    />
  );
}
