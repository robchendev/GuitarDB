export type NotationOptions = {
  playback: boolean;
  header: boolean;
  wristThump: boolean;
  thumbSlap: boolean;
};

export const defaultNotationOptions: NotationOptions = {
  playback: true,
  header: true,
  wristThump: false,
  thumbSlap: false,
};

export function parseNotationOptions(meta: unknown): NotationOptions | null {
  if (meta === undefined || meta === '') return defaultNotationOptions;
  if (typeof meta !== 'string') return null;
  const flags = meta.split(/[ \t]+/).filter(Boolean);
  if (
    new Set(flags).size !== flags.length ||
    flags.some(
      (flag) =>
        ![
          'playback=false',
          'header=false',
          'wrist-thump=true',
          'thumb-slap=true',
        ].includes(flag),
    )
  )
    return null;
  return {
    playback: !flags.includes('playback=false'),
    header: !flags.includes('header=false'),
    wristThump: flags.includes('wrist-thump=true'),
    thumbSlap: flags.includes('thumb-slap=true'),
  };
}

export function notationInfo(options: NotationOptions): string {
  return [
    'tab',
    ...(!options.playback ? ['playback=false'] : []),
    ...(!options.header ? ['header=false'] : []),
    ...(options.wristThump ? ['wrist-thump=true'] : []),
    ...(options.thumbSlap ? ['thumb-slap=true'] : []),
  ].join(' ');
}
