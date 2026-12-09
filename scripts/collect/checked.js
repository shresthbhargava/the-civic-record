// When each source was last confirmed to match the data on the site. A source counts as confirmed when
// it was read and matched; a change waiting for review, or a failed read, leaves the date as it was.
import { readJson, longDate } from './lib.js';
import { writeFileSync } from 'node:fs';
import { daysSince, latestDate } from '../../src/help/freshness.js';

const FLAG_AFTER_DAYS = 28;
// The dates file reaches the site only through the reviewed pull request. Renewing it at most every
// three weeks, unless a pull request is being opened anyway, avoids a date-only pull request each week.
const RENEW_AFTER_DAYS = 21;

export function recordChecks(results, today = new Date(), path = 'src/data/checked.json') {
  const checked = readJson(path) ?? {};
  const anyChanged = results.some((r) => r.changed);
  for (const r of results) {
    if (r.failed || r.changed) continue;
    const age = daysSince(checked[r.key], today);
    if (anyChanged || age === null || age >= RENEW_AFTER_DAYS) checked[r.key] = longDate(today);
  }
  writeFileSync(path, `${JSON.stringify(checked, null, 2)}\n`);
  return results.flatMap((r) => {
    const days = daysSince(latestDate(checked[r.key], r.after?.meta?.collectedOn), today);
    return days !== null && days > FLAG_AFTER_DAYS ? [`${r.label}: not confirmed against the official source for ${days} days`] : [];
  });
}
