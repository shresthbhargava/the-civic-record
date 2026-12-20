// How old a date like "9 December 2026" is, in plain words, counted in India time.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAY = 24 * 60 * 60 * 1000;
export const STALE_AFTER_DAYS = 60;

function dayNumber(text) {
  const m = String(text ?? '').trim().match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})$/);
  const month = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  return month < 0 ? null : Date.UTC(Number(m[3]), month, Number(m[1])) / DAY;
}

const todayNumber = (now) => dayNumber(now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }));

export function daysSince(text, now = new Date()) {
  const then = dayNumber(text);
  return then === null ? null : todayNumber(now) - then;
}

// The collectors use this file without the site's packages, so the translator is passed in
const plain = (text, { n } = {}) => text.replace('{n}', n);

export function ageInWords(text, now = new Date(), say = plain) {
  const days = daysSince(text, now);
  if (days === null) return null;
  if (days <= 0) return say('today');
  if (days === 1) return say('yesterday');
  if (days < 14) return say('{n} days ago', { n: days });
  if (days < 60) return say('{n} weeks ago', { n: Math.floor(days / 7) });
  if (days < 365) return say('{n} months ago', { n: Math.floor(days / 30) });
  return say('over a year ago');
}

export const isStale = (text, now = new Date()) => (daysSince(text, now) ?? 0) > STALE_AFTER_DAYS;

export function latestDate(...texts) {
  const known = texts.filter((t) => dayNumber(t) !== null);
  return known.length ? known.reduce((a, b) => (dayNumber(b) > dayNumber(a) ? b : a)) : null;
}
