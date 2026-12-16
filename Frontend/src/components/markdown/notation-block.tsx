import { useNotation } from './notation-api';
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
  const score = useNotation(id);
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
