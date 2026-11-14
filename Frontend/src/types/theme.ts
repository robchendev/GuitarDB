export type Theme = 'light' | 'dark';

export type ThemeSnapshot = {
  theme: Theme;
  notice: string | null;
};

declare global {
  interface Window {
    guitarDBTheme: {
      getSnapshot: () => ThemeSnapshot;
      subscribe: (listener: () => void) => () => void;
      toggle: () => void;
    };
  }
}
