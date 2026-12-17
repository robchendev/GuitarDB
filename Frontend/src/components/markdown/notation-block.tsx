import { useContext } from 'react';

import { useNotation } from './notation-api';
import { LocalNotationContext } from './notation-local';
import { NotationView } from './notation-view';
import {
  defaultNotationOptions,
  type NotationOptions,
} from './notation-options';

export function NotationBlock({
  id,
  options = defaultNotationOptions,
  allowDownload = false,
}: {
  id: string;
  options?: NotationOptions;
  allowDownload?: boolean;
}) {
  const local = useContext(LocalNotationContext).get(id.toLowerCase());
  return local ? (
    <NotationView
      key={id}
      notation={local.notation}
      options={options}
      allowDownload={allowDownload}
    />
  ) : (
    <SavedNotation id={id} options={options} allowDownload={allowDownload} />
  );
}

function SavedNotation({
  id,
  options,
  allowDownload,
}: {
  id: string;
  options: NotationOptions;
  allowDownload: boolean;
}) {
  const score = useNotation(id);
  if (score.isPending) return <p role="status">Loading notation...</p>;
  if (score.error) return <p role="alert">{score.error.message}</p>;
  return (
    <NotationView
      key={id}
      notation={score.data}
      options={options}
      allowDownload={allowDownload}
    />
  );
}
