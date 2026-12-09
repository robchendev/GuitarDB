export function isExternalLink(value: string): boolean {
  if (
    value.length > 2048 ||
    /[\s\\]|\p{Cc}/u.test(value) ||
    !/^https?:\/\//i.test(value)
  )
    return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}
