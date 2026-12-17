import type { model } from '@coderline/alphatab';
import { useEffect, useState } from 'react';

import { parseNotationSource } from './notation-import';
import { NotationError } from './notation-error';
import { NotationView } from './notation-view';
import type { NotationOptions } from './notation-options';

export function NotationBlock({
  source,
  options,
  allowDownload = false,
}: {
  source: string;
  options: NotationOptions;
  allowDownload?: boolean;
}) {
  const [result, setResult] = useState<{
    source: string;
    score?: model.Score;
    error?: string;
  } | null>(null);
  useEffect(() => {
    let active = true;
    void parseNotationSource(source).then(
      (score) => {
        if (active) setResult({ source, score });
      },
      (error: unknown) => {
        if (active)
          setResult({
            source,
            error:
              error instanceof Error
                ? error.message
                : 'The notation could not be read.',
          });
      },
    );
    return () => {
      active = false;
    };
  }, [source]);
  if (result?.source !== source)
    return <p role="status">Loading notation...</p>;
  if (result.error) return <NotationError />;
  return result.score ? (
    <NotationView
      notation={result.score}
      options={options}
      allowDownload={allowDownload}
    />
  ) : null;
}
