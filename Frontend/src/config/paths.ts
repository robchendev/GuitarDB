import { serializeFilterTree } from '@/lib/entities/filter-tree';
import type {
  BrandRevisionReference,
  GuitarRevisionReference,
  LuthierRevisionReference,
  PickupRevisionReference,
  StringSetRevisionReference,
  GuitaristRevisionReference,
} from '@/types/revisions';

export const editorAuthRouteId = 'entity-editor-auth';

export function discussionPostPath(path: string, id: number) {
  return `${path}?post=${id}#post-${id}`;
}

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

export function materialRevisionPath(
  resource: 'materials' | 'material-construction-grades',
  entityId: number | null,
  revisionId: number,
) {
  return `/${resource}/${entityId ?? 'new'}/revisions/${revisionId}`;
}

export function pickupRevisionPath(snapshot: PickupRevisionReference) {
  return `/pickups/${snapshot.pickupId ?? 'new'}/revisions/${snapshot.id}`;
}

export function stringSetRevisionPath(snapshot: StringSetRevisionReference) {
  return `/string-sets/${snapshot.stringSetId ?? 'new'}/revisions/${snapshot.id}`;
}

export function tunerMachineHeadRevisionPath(snapshot: {
  tunerMachineHeadId: number | null;
  id: number;
}) {
  return `/tuner-machine-heads/${snapshot.tunerMachineHeadId ?? 'new'}/revisions/${snapshot.id}`;
}

export function guitaristRevisionPath(snapshot: GuitaristRevisionReference) {
  return `/guitarists/${snapshot.guitaristId ?? 'new'}/revisions/${snapshot.id}`;
}

export function safeRedirect(value: string | null) {
  if (!value || !/^\/(?!\/)/.test(value) || /[\\\s]/.test(value)) return '/';
  const url = new URL(value, window.location.origin);
  const routes = [
    /^\/$/,
    /^\/tutorials(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/moderation\/tutorial-tags\/?$/,
    /^\/guitars(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/guitars\/[1-9]\d*\/(?:sound-profiles|reviews)\/?$/,
    /^\/guitars\/[1-9]\d*\/reviews\/[1-9]\d*\/?$/,
    /^\/brands(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/luthiers(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/(?:materials|material-construction-grades)(?:\/(?:[1-9]\d*|new)(?:\/revisions(?:\/[1-9]\d*(?:\/[1-9]\d*)?)?)?)?\/?$/,
    /^\/pickups(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/string-sets(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/tuner-machine-heads(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/guitarists(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/users(?:\/[a-zA-Z0-9-]{1,20}(?:\/(?:contributions|revisions|sound-profile-votes|forum-posts|reviews))?)?\/?$/,
    /^\/drafts\/?$/,
    /^\/recent-changes\/?$/,
    /^\/forums(?:\/(?:new|threads\/[1-9]\d*))?\/?$/,
    /^\/notifications\/?$/,
    /^\/moderation\/?$/,
    /^\/settings(?:\/guitarist-link)?\/?$/,
    /^\/admin(?:\/(?:users|guitars|server-error|materials|material-construction-grades|guitar-body-shapes|guitar-bracing-types))?\/?$/,
    /^\/admin\/verifications\/?$/,
  ];
  if (
    url.origin !== window.location.origin ||
    !routes.some((route) => route.test(url.pathname))
  ) {
    return '/';
  }
  return url.pathname + url.search + url.hash;
}
