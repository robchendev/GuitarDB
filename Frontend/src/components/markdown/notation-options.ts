export type NotationTempo = {
  unit: 'quarter' | 'dotted-quarter';
  bpm: number;
};

export const defaultNotationTempo: NotationTempo = { unit: 'quarter', bpm: 60 };

export type NotationOptions = {
  wristThump: boolean;
  thumbSlap: boolean;
  tempo?: NotationTempo;
};

export const defaultNotationOptions: NotationOptions = {
  wristThump: false,
  thumbSlap: false,
};

export const maxNotationSourceLength = 32_768;

export function notationText(source: string, options: NotationOptions): string {
  return [
    ...(options.wristThump ? ['wrist-thump: enabled'] : []),
    ...(options.thumbSlap ? ['thumb-slap: enabled'] : []),
    ...(options.tempo
      ? [`tempo: ${options.tempo.unit} = ${options.tempo.bpm}`]
      : []),
    '---',
    source,
  ].join('\n');
}

export function parseNotation(value: string, meta: unknown) {
  if (meta !== undefined && meta !== '') return null;
  const separator = /^---\r?\n/m.exec(value);
  if (!separator) return null;
  const source = value.slice(separator.index + separator[0].length);
  if (
    /^\p{White_Space}*$/u.test(source) ||
    source.length > maxNotationSourceLength
  )
    return null;
  const header = value.slice(0, separator.index);
  const metadata = header ? header.replace(/\r?\n$/, '').split(/\r?\n/) : [];
  const options = { ...defaultNotationOptions };
  const keys = new Set<string>();
  for (const line of metadata) {
    const entry = /^[ \t]*([a-z-]+)[ \t]*:[ \t]*(.+?)[ \t]*$/.exec(line);
    if (!entry) return null;
    const [, key, setting] = entry;
    if (!key || !setting || keys.has(key)) return null;
    keys.add(key);
    if (key === 'tempo') {
      const tempo =
        /^(quarter|dotted-quarter)[ \t]*=[ \t]*([1-9][0-9]{0,2})$/.exec(
          setting,
        );
      if (!tempo) return null;
      const [, unit, value] = tempo;
      const bpm = Number(value);
      if (
        (unit !== 'quarter' && unit !== 'dotted-quarter') ||
        bpm < 20 ||
        bpm > 600
      )
        return null;
      options.tempo = { unit, bpm };
    } else {
      if (
        (key !== 'wrist-thump' && key !== 'thumb-slap') ||
        (setting !== 'enabled' && setting !== 'disabled')
      )
        return null;
      options[key === 'wrist-thump' ? 'wristThump' : 'thumbSlap'] =
        setting === 'enabled';
    }
  }
  return { source, options };
}

export function parseNotationFence(value: string) {
  const opening = /^```tab\r?\n/.exec(value);
  const closing = /\r?\n```$/.exec(value);
  return !opening || !closing || closing.index < opening[0].length
    ? null
    : parseNotation(value.slice(opening[0].length, closing.index), undefined);
}
