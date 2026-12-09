// Sitting Lok Sabha members, from the Parliament of India's member list. Name, party, state and
// constituency only: the source also carries addresses, phone numbers and birth dates, never copied.
import { SITE_STATES, fetchOfficial, siteStateName, guardRemovals, readJson, writeJsonIfChanged, longDate } from './lib.js';

export const MPS_URL = 'https://sansad.in/api_ls/member?loksabha=18&page=1&size=600';

export function parseMembers(json) {
  const list = json?.membersDtoList;
  const total = json?.metaDatasDto?.totalElements;
  if (!Array.isArray(list) || typeof total !== 'number') throw new Error('The MP list layout has changed');
  if (total > list.length) throw new Error(`The MP list says it has ${total} members but returned ${list.length}`);
  return list
    .filter((m) => m.status === 'Sitting')
    .map((m) => ({
      name: String(m.mpFirstLastName ?? '').trim(),
      party: String(m.partyFname ?? '').trim(),
      partyShort: String(m.partySname ?? '').trim(),
      state: siteStateName(m.stateName) ?? String(m.stateName ?? '').trim(),
      constituency: String(m.constName ?? '').trim(),
    }))
    .sort((a, b) => a.state.localeCompare(b.state) || a.constituency.localeCompare(b.constituency));
}

const seatKey = (row) => `${row.state}|${row.constituency}`;

export async function collectMps({ fetchImpl = fetch, today = new Date(), path = 'public/data/mps.json' } = {}) {
  const before = readJson(path);
  try {
    const rows = parseMembers(JSON.parse(await fetchOfficial(MPS_URL, { fetchImpl })));
    const guard = guardRemovals((before?.rows ?? []).map(seatKey), rows.map(seatKey));
    if (!guard.ok) return { changed: false, failed: `MP list not updated: ${guard.reason}`, flagged: [], before, after: before };
    const unknown = [...new Set(rows.map((r) => r.state).filter((s) => !SITE_STATES.includes(s)))];
    const flagged = unknown.map((s) => `${s}: MP state name the site does not know, kept as printed`);
    const after = { meta: { source: 'https://sansad.in/ls/members', collectedOn: longDate(today) }, rows };
    const changed = writeJsonIfChanged(path, after);
    return { changed, flagged, before, after: changed ? after : before };
  } catch (error) {
    return { changed: false, failed: `MP list not updated: ${error.message}`, flagged: [], before, after: before };
  }
}
