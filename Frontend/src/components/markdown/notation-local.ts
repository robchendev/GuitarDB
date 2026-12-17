import { createContext } from 'react';

import type { Notation } from './notation-api';

export type LocalNotation = {
  file: File;
  notation: Notation;
  saved?: boolean;
};

export const LocalNotationContext = createContext<
  ReadonlyMap<string, LocalNotation>
>(new Map());
