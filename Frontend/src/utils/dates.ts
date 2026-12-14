const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short' });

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

export function readableDateRange(
  startDate?: string | null,
  endDate?: string | null,
) {
  if (startDate && endDate) return `${startDate} to ${endDate}`;
  if (startDate) return `From ${startDate}`;
  if (endDate) return `Until ${endDate}`;
  return '';
}
