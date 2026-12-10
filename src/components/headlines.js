// A headline scrolling under our masthead reads as our own claim once it is old or unsourced.
export const MAX_AGE_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

// The API sends dates as text ("2026-12-01T09:00:00") or as [year, month, day, hour, minute]
function toDate(value) {
  if (Array.isArray(value)) {
    const [year, month, day, hour = 0, minute = 0] = value;
    return new Date(year, month - 1, day, hour, minute);
  }
  if (typeof value !== 'string') return new Date(NaN);
  return new Date(value.length === 10 ? `${value}T00:00:00` : value);
}

export function isRecent(value, now = new Date()) {
  const age = now - toDate(value);
  // One day ahead is allowed for time zone differences
  return age <= MAX_AGE_DAYS * DAY && age >= -DAY;
}

export function tickerItems(articles, now = new Date()) {
  return (articles ?? [])
    .filter(a => a.title && a.sourceName && isRecent(a.publishedAt, now))
    .map(a => ({
      id: a.id,
      title: a.title,
      source: a.sourceName,
      date: toDate(a.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    }));
}
