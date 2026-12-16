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

export function updateNotationOptions(
  body: string,
  start: number,
  end: number,
  id: string,
  options: NotationOptions,
) {
  const block = body.slice(start, end);
  const newline = block.includes('\r\n') ? '\r\n' : '\n';
  const lines = block.split(/\r?\n/);
  const opening = lines[0] ?? '';
  const fence = opening.match(/^ {0,3}(`{3,}|~{3,})[ \t]*tab[ \t]*$/i)?.[1];
  if (!fence) throw new Error('The Tab block could not be updated.');
  const prefix = lines
    .slice(1)
    .map(
      (line) =>
        line.match(/^([ \t>]*)(?:id|wrist-thump|thumb-slap)[ \t]*:/)?.[1],
    )
    .find((value) => value !== undefined);
  if (prefix === undefined)
    throw new Error('The Tab block could not be updated.');
  const last = lines.at(-1) ?? '';
  const closing = last.match(/^[ \t>]*(`{3,}|~{3,})[ \t]*$/)?.[1];
  const suffix =
    closing && closing[0] === fence[0] && closing.length >= fence.length
      ? `${newline}${last}`
      : '';
  const content = notationText(id, options)
    .split('\n')
    .map((line) => `${prefix}${line}`)
    .join(newline);
  return `${body.slice(0, start)}${opening}${newline}${content}${suffix}${body.slice(end)}`;
}
