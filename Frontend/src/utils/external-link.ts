import { z } from 'zod';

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

export const externalUrlSchema = z.string().refine(isExternalLink, {
  message:
    'Use a full HTTP or HTTPS URL (up to 2048 characters) without credentials, whitespace or backslashes.',
});

export const websitesFieldSchema = z
  .object({ url: externalUrlSchema })
  .array()
  .max(10);
