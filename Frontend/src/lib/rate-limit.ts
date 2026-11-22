export function retryAfterSeconds(headers: Headers): number | undefined {
  const value = headers.get('Retry-After')?.trim();
  if (!value) return undefined;
  if (/^\d+$/.test(value)) {
    const seconds = Number(value);
    return Number.isSafeInteger(seconds) ? seconds : undefined;
  }
  if (
    !/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(
      value,
    )
  )
    return undefined;
  const retryAt = Date.parse(value);
  if (!Number.isFinite(retryAt)) return undefined;
  const serverDate = Date.parse(headers.get('Date') ?? '');
  return Math.max(
    0,
    Math.ceil(
      (retryAt - (Number.isFinite(serverDate) ? serverDate : Date.now())) /
        1000,
    ),
  );
}

export function rateLimitMessage(seconds?: number): string {
  if (seconds === undefined || seconds <= 0)
    return 'Please give GuitarDB a moment, then try again.';
  const [amount, unit] =
    seconds < 60
      ? [Math.ceil(seconds), 'second']
      : seconds < 3600
        ? [Math.ceil(seconds / 60), 'minute']
        : [Math.ceil(seconds / 3600), 'hour'];
  return `Please give GuitarDB a moment. Try again in ${amount} ${unit}${amount === 1 ? '' : 's'}.`;
}
