const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short' });
const relativeTime = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE;
const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;
const RELATIVE_CUTOFF_DAYS = 7;

export function readableDate(
  value: string | null,
  format: 'numeric' | 'short-month' = 'numeric',
) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  const pad = (number: number) => String(number).padStart(2, '0');
  const day =
    format === 'short-month'
      ? `${shortMonth.format(date)} ${date.getDate()} ${date.getFullYear()}`
      : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day} ${date.getHours() % 12 || 12}:${pad(date.getMinutes())} ${date.getHours() >= 12 ? 'PM' : 'AM'}`;
}

export function relativeDate(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  const elapsedSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (elapsedSeconds < SECONDS_PER_MINUTE) {
    return 'just now';
  }
  if (elapsedSeconds < SECONDS_PER_HOUR) {
    return relativeTime.format(
      -Math.floor(elapsedSeconds / SECONDS_PER_MINUTE),
      'minute',
    );
  }
  if (elapsedSeconds < SECONDS_PER_DAY) {
    return relativeTime.format(
      -Math.floor(elapsedSeconds / SECONDS_PER_HOUR),
      'hour',
    );
  }

  const elapsedDays = Math.floor(elapsedSeconds / SECONDS_PER_DAY);
  if (elapsedDays < RELATIVE_CUTOFF_DAYS) {
    return relativeTime.format(-elapsedDays, 'day');
  }

  return readableDate(value, 'short-month');
}

export function readableDateRange(
  startDate?: string | null,
  endDate?: string | null,
) {
  if (startDate && endDate) return `${startDate} to ${endDate}`;
  if (startDate) return `From ${startDate}`;
  if (endDate) return `Until ${endDate}`;
  return '';
}
