export type NotationOptions = {
  wristThump: boolean;
  thumbSlap: boolean;
  stretchForce: number;
};

const defaultNotationOptions: NotationOptions = {
  wristThump: false,
  thumbSlap: false,
  stretchForce: 1,
};

export const maxNotationSourceLength = 32_768;

function parseNotation(value: string) {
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
    if (key === 'stretch-force') {
      if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(setting)) return null;
      const force = Number(setting);
      if (!Number.isFinite(force) || force <= 0) return null;
      options.stretchForce = force;
      continue;
    }
    if (
      (key !== 'wrist-thump' && key !== 'thumb-slap') ||
      (setting !== 'enabled' && setting !== 'disabled')
    )
      return null;
    options[key === 'wrist-thump' ? 'wristThump' : 'thumbSlap'] =
      setting === 'enabled';
  }
  return { source, options };
}

export function parseNotationFence(value: string) {
  const opening = /^```tab\r?\n/.exec(value);
  const closing = /\r?\n```$/.exec(value);
  return !opening || !closing || closing.index < opening[0].length
    ? null
    : parseNotation(value.slice(opening[0].length, closing.index));
}
