export type NotationOptions = { playback: boolean; header: boolean };

export const defaultNotationOptions: NotationOptions = {
  playback: true,
  header: true,
};

export function parseNotationOptions(meta: unknown): NotationOptions | null {
  if (meta === undefined || meta === '') return defaultNotationOptions;
  if (typeof meta !== 'string') return null;
  const flags = meta.split(/[ \t]+/).filter(Boolean);
  if (
    new Set(flags).size !== flags.length ||
    flags.some((flag) => flag !== 'playback=false' && flag !== 'header=false')
  )
    return null;
  return {
    playback: !flags.includes('playback=false'),
    header: !flags.includes('header=false'),
  };
}

export function notationInfo(options: NotationOptions): string {
  return [
    'tab',
    ...(!options.playback ? ['playback=false'] : []),
    ...(!options.header ? ['header=false'] : []),
  ].join(' ');
}
