import { serializeFilterTree } from '@/lib/catalog/filter-tree';
import type {
  BrandRevisionReference,
  GuitarRevisionReference,
  LuthierRevisionReference,
  GuitaristRevisionReference,
} from '@/types/revisions';

export const editorAuthRouteId = 'catalog-editor-auth';

export function guitarsByMakerPath(
  field: 'brandId' | 'luthierId',
  value: number,
) {
  const filters = serializeFilterTree({
    operator: 'and',
    items: [{ field, value }],
  });
  return `/guitars?${new URLSearchParams({ filters })}`;
}

export function editorSignInPath(userId: number) {
  return `/signin?${new URLSearchParams({ reauthenticate: String(userId) })}`;
}

export function revisionPath(snapshot: GuitarRevisionReference) {
  return `/guitars/${snapshot.guitarId ?? 'new'}/revisions/${snapshot.id}`;
}

export function brandRevisionPath(snapshot: BrandRevisionReference) {
  return `/brands/${snapshot.brandId ?? 'new'}/revisions/${snapshot.id}`;
}

export function luthierRevisionPath(snapshot: LuthierRevisionReference) {
  return `/luthiers/${snapshot.luthierId ?? 'new'}/revisions/${snapshot.id}`;
}

export function guitaristRevisionPath(snapshot: GuitaristRevisionReference) {
  return `/guitarists/${snapshot.guitaristId ?? 'new'}/revisions/${snapshot.id}`;
}

export function safeRedirect(value: string | null) {
  if (!value || !/^\/(?!\/)/.test(value) || /[\\\s]/.test(value)) return '/';
  const url = new URL(value, window.location.origin);
  const routes = [
    /^\/$/,
    /^\/guitars(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/guitars\/[1-9]\d*\/(?:sound-profiles|reviews)\/?$/,
    /^\/brands(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/luthiers(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/guitarists(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/users(?:\/[a-zA-Z0-9-]{1,20}(?:\/(?:contributions|revisions))?)?\/?$/,
    /^\/drafts\/?$/,
    /^\/moderation(?:\/approved)?\/?$/,
    /^\/settings(?:\/authoritative-verification)?\/?$/,
    /^\/admin(?:\/(?:users|guitars|materials|server-error))?\/?$/,
    /^\/admin\/verifications(?:\/[a-zA-Z0-9-]{1,20})?\/?$/,
  ];
  if (
    url.origin !== window.location.origin ||
    !routes.some((route) => route.test(url.pathname))
  ) {
    return '/';
  }
  return url.pathname + url.search + url.hash;
}
