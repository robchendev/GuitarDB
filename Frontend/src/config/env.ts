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
