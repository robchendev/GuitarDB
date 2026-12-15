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

  return (
    option.name.toLowerCase().includes(search) ||
    (option.brand != null &&
      String(option.brand).toLowerCase().includes(search))
  );
}
