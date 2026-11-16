import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const source = readFileSync(resolve('public', 'theme.js'), 'utf8');

export function bootTheme(dark = false, storage: Storage = localStorage) {
  const media = Object.assign(new EventTarget(), { matches: dark });
  const browser = Object.assign(new EventTarget(), {
    localStorage: storage,
    matchMedia: () => media,
    guitarDBTheme: undefined as Window['guitarDBTheme'] | undefined,
  });
  runInNewContext(source, { window: browser, document, console });
  const store = browser.guitarDBTheme;
  if (!store) throw new Error('Theme bootstrap did not initialize.');
  window.guitarDBTheme = store;
  return {
    store,
    changeSystem: (next: boolean) => {
      media.matches = next;
      media.dispatchEvent(new Event('change'));
    },
    storageEvent: (value: string | null, key = 'guitardb-theme') => {
      browser.dispatchEvent(
        new StorageEvent('storage', { key, newValue: value }),
      );
    },
  };
}
