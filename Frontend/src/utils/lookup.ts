export type LookupReference = {
  id?: number | string | null;
  name: string;
  brand?: string | null | undefined;
};

export function lookupKey(option: LookupReference) {
  return `e${option.id}`;
}

export function lookupLabel(option: LookupReference): string;
export function lookupLabel(
  option: LookupReference | null | undefined,
): string | undefined;
export function lookupLabel(option: LookupReference | null | undefined) {
  if (!option) return undefined;
  const shown = option.brand ? `${option.brand} - ${option.name}` : option.name;
  return `${shown} (#${option.id})`;
}

export function matchesLookup(option: LookupReference, query: string) {
  const search = query.trim().toLowerCase();
  if (search.startsWith('#')) {
    return (
      option.id != null &&
      String(option.id).toLowerCase() === search.slice(1).trim()
    );
  }
  const words = search
    .split(/[\s\p{White_Space}]+/u)
    .filter((w) => w !== '' && w !== '-');
  return words.every(
    (word) =>
      option.name.toLowerCase().includes(word) ||
      (option.brand != null &&
        String(option.brand).toLowerCase().includes(word)),
  );
}

export function lookupSearchParams(query: string) {
  const search = query.trim();
  if (!search.startsWith('#')) return new URLSearchParams({ name: search });

  const id = search.slice(1).trim();
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2_147_483_647)
    throw new Error('Use # followed by a positive whole-number ID.');
  return new URLSearchParams({ id });
}
