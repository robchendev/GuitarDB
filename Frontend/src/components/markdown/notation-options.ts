export type NotationOptions = {
  standard: boolean;
  tab: boolean;
  playback: boolean;
  header: boolean;
  wristThump: boolean;
  thumbSlap: boolean;
};

export const defaultNotationOptions: NotationOptions = {
  standard: true,
  tab: true,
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
          'standard=false',
          'tab=false',
        ].includes(flag),
    ) ||
    (flags.includes('standard=false') && flags.includes('tab=false'))
  )
    return null;
  return {
    standard: !flags.includes('standard=false'),
    tab: !flags.includes('tab=false'),
    playback: !flags.includes('playback=false'),
    header: !flags.includes('header=false'),
    wristThump: flags.includes('wrist-thump=true'),
    thumbSlap: flags.includes('thumb-slap=true'),
  };
}

export function notationInfo(options: NotationOptions): string {
  return [
    'tab',
    ...(!options.standard ? ['standard=false'] : []),
    ...(!options.tab ? ['tab=false'] : []),
    ...(!options.playback ? ['playback=false'] : []),
    ...(!options.header ? ['header=false'] : []),
    ...(options.wristThump ? ['wrist-thump=true'] : []),
    ...(options.thumbSlap ? ['thumb-slap=true'] : []),
  ].join(' ');
}

export function notationReference(value: string, meta: unknown) {
  const options = parseNotationOptions(meta);
  const id = value.trim();
  return options &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ? { id, options }
    : null;
}

export function updateNotationOptions(
  body: string,
  start: number,
  options: NotationOptions,
) {
  const newline = body.indexOf('\n', start);
  const end = newline === -1 ? body.length : newline;
  const opening = body.slice(start, end);
  const fence = opening.match(/^ {0,3}(`{3,}|~{3,})/)?.[0];
  if (!fence) throw new Error('The Tab block could not be updated.');
  return `${body.slice(0, start)}${fence}${notationInfo(options)}${opening.endsWith('\r') ? '\r' : ''}${body.slice(end)}`;
}
