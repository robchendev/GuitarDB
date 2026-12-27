import { z } from 'zod';

export const MAX_EXTERNAL_URL_LENGTH = 2048;
export const MAX_WEBSITES = 10;

export function isExternalLink(value: string): boolean {
  if (
    value.length > MAX_EXTERNAL_URL_LENGTH ||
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

export const externalUrlSchema = z.string().refine(isExternalLink, {
  message: `Use a full HTTP or HTTPS URL (up to ${MAX_EXTERNAL_URL_LENGTH} characters) without credentials, whitespace or backslashes.`,
});

export const websitesFieldSchema = z
  .object({ url: externalUrlSchema })
  .array()
  .max(MAX_WEBSITES);
