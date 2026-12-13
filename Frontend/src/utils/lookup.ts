export type LookupReference = {
  id?: number | string | null;
  revisionId?: number | null;
  name: string;
  status?: string | undefined;
  brand?: string | null | undefined;
};

export function lookupKey(option: LookupReference) {
  return option.revisionId != null ? `r${option.revisionId}` : `e${option.id}`;
}

export function lookupLabel(option: LookupReference): string;
export function lookupLabel(
  option: LookupReference | null | undefined,
): string | undefined;
export function lookupLabel(option: LookupReference | null | undefined) {
  if (!option) return undefined;
  const shown = option.brand ? `${option.brand} - ${option.name}` : option.name;
  return option.revisionId != null
    ? `${shown} (r${option.revisionId} · ${option.status ?? 'Pending'})`
    : `${shown} (#${option.id})`;
}

export function matchesLookup(option: LookupReference, query: string) {
  const search = query.trim().toLowerCase();
  if (/^#?r\d+$/.test(search)) {
    return String(option.revisionId) === search.replace(/^#?r/, '');
  }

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
