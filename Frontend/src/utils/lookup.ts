export type LookupReference = {
  id?: number | string | null;
  name: string;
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
  return `${option.name} (#${option.id})`;
}

export function matchesLookup(option: LookupReference, query: string) {
  const search = query.trim().toLowerCase();
  return search.startsWith('#')
    ? option.id != null &&
        String(option.id).toLowerCase() === search.slice(1).trim()
    : option.name.toLowerCase().includes(search);
}
