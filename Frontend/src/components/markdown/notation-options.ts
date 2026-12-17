export type NotationOptions = {
  wristThump: boolean;
  thumbSlap: boolean;
};

export const defaultNotationOptions: NotationOptions = {
  wristThump: false,
  thumbSlap: false,
};

export function notationText(id: string, options: NotationOptions): string {
  return [
    `id: ${id}`,
    `wrist-thump: ${options.wristThump ? 'enabled' : 'disabled'}`,
    `thumb-slap: ${options.thumbSlap ? 'enabled' : 'disabled'}`,
  ].join('\n');
}

export function notationReference(value: string, meta: unknown) {
  if (meta !== undefined && meta !== '') return null;
  const options = { ...defaultNotationOptions };
  const keys = new Set<string>();
  let id: string | undefined;
  for (const line of value.split(/\r\n|\n|\r/)) {
    if (!line.trim()) continue;
    const entry = /^([a-z-]+)[ \t]*:[ \t]*(\S+)$/.exec(line.trim());
    if (!entry) return null;
    const [, key, setting] = entry;
    if (!key || !setting || keys.has(key)) return null;
    keys.add(key);
    if (key === 'id') {
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          setting,
        )
      )
        return null;
      id = setting;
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
  return id ? { id, options } : null;
}
