function httpUrl(value: string, name: string) {
  const url = new URL(value, window.location.origin);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new Error(`${name} must be an HTTP(S) URL without credentials.`);
  }
  if (url.search || url.hash) {
    throw new Error(`${name} must not include a query or fragment.`);
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

export const apiUrl = httpUrl(
  String(import.meta.env.VITE_API_URL || '/api/'),
  'VITE_API_URL',
);
const legacyUrl = import.meta.env.VITE_LEGACY_APP_URL;
export const legacyAppUrl = legacyUrl
  ? httpUrl(legacyUrl, 'VITE_LEGACY_APP_URL')
  : null;

// Only implemented React destinations may be used for a post-auth redirect.
export function safeRedirect(value: string | null) {
  if (!value || !/^\/(?!\/)/.test(value) || /[\\\s]/.test(value)) return '/';
  const url = new URL(value, window.location.origin);
  const routes = [
    /^\/$/,
    /^\/guitars(?:\/(?:create|[1-9]\d*|new)(?:\/(?:edit|revisions(?:\/[1-9]\d*(?:\/(?:edit|[1-9]\d*))?)?))?)?\/?$/,
    /^\/users(?:\/[a-zA-Z0-9-]{1,20}(?:\/(?:contributions|revisions))?)?\/?$/,
    /^\/(?:restricted|settings)\/?$/,
    /^\/admin(?:\/(?:users|guitars|server-error))?\/?$/,
  ];
  if (
    url.origin !== window.location.origin ||
    !routes.some((route) => route.test(url.pathname))
  ) {
    return '/';
  }
  return url.pathname + url.search + url.hash;
}
