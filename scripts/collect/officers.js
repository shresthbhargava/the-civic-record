// State Nodal Public Grievance Officers, from the central government's CPGRAMS list.
import { readFileSync } from 'node:fs';
import {
  SITE_STATES, fetchOfficial, siteStateName, isTitleLike, hasContactDetail, guardRemovals, readJson,
  writeJsonIfChanged, longDate,
} from './lib.js';

export const OFFICERS_URL = 'https://pgportal.gov.in/Home/NodalPgOfficersState';
const HEADERS = [
  'S.No.', 'Ministry/Department/Organisation', 'Nodal Public Grievance Officer Name and Designation', 'Address',
  'Phone No/Fax/Email',
];
const OVERRIDES = new URL('./overrides.json', import.meta.url);
// Words that mean an address has slipped into the name-and-post cell
const ADDRESS_WORDS = /\b(room|floor|bhawan|bhavan|block|sector|marg|road|building|nagar|lane)\b/i;

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');
const text = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

export function parseOfficersPage(html) {
  const headers = [...html.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => text(m[1]));
  if (JSON.stringify(headers) !== JSON.stringify(HEADERS)) {
    throw new Error(`The officer page layout has changed: columns are now ${headers.join(' | ')}`);
  }
  const dated = html.match(/Updated On:\s*(\d{2})-(\d{2})-(\d{4})/);
  const pageUpdated = dated ? longDate(new Date(`${dated[3]}-${dated[2]}-${dated[1]}T12:00:00+05:30`)) : null;

  const rows = [];
  const flagged = pageUpdated ? [] : ['The page no longer prints its "Updated On" date'];
  for (const [, tr] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (cells.length === 0) continue;
    if (cells.length !== HEADERS.length) throw new Error(`The officer page layout has changed: a row has ${cells.length} cells`);
    // Only the state and the name-and-post cells are read; the address and phone columns never are
    const source = text(cells[1]);
    const state = siteStateName(source);
    if (!state) { flagged.push(`${source}: not a state or territory the site knows, so left out`); continue; }
    const [nameHtml, ...postHtml] = cells[2].split(/<br\s*\/?>/i);
    let name = text(nameHtml) || null;
    const post = text(postHtml.join(' ')) || null;
    if (!post || hasContactDetail(`${name} ${post}`) || ADDRESS_WORDS.test(`${name} ${post}`)) {
      flagged.push(`${state}: the name or post cell is empty or holds contact details, so this row was left out`);
      continue;
    }
    if (name && isTitleLike(name, post)) {
      flagged.push(`${state}: "${name}" reads as a job title, so no name is shown`);
      name = null;
    }
    rows.push({ state, name, post });
  }
  return { pageUpdated, rows, flagged };
}

function applyOverrides(rows, flagged) {
  const overrides = JSON.parse(readFileSync(OVERRIDES, 'utf8'));
  for (const [state, { reason, ...fields }] of Object.entries(overrides)) {
    if (!rows[state]) continue;
    rows[state] = { ...rows[state], ...fields };
    flagged.push(`${state}: hand-kept override applied (${reason})`);
  }
}

export async function collectOfficers({ fetchImpl = fetch, today = new Date(), path = 'src/data/state-officers.json' } = {}) {
  const before = readJson(path);
  try {
    const { pageUpdated, rows: list, flagged } = parseOfficersPage(await fetchOfficial(OFFICERS_URL, { fetchImpl }));
    const rows = {};
    for (const state of SITE_STATES) {
      const row = list.find((r) => r.state === state);
      if (row) rows[state] = { name: row.name, post: row.post };
    }
    const guard = guardRemovals(Object.keys(before?.rows ?? {}), Object.keys(rows));
    if (!guard.ok) return { changed: false, failed: `Officer list not updated: ${guard.reason}`, flagged, before, after: before };
    // States missing from the page keep their last good entry
    for (const [state, row] of Object.entries(before?.rows ?? {})) {
      if (!rows[state]) { rows[state] = row; flagged.push(`${state}: missing from the page, last good entry kept`); }
    }
    applyOverrides(rows, flagged);
    const ordered = Object.fromEntries(SITE_STATES.filter((s) => rows[s]).map((s) => [s, rows[s]]));
    const after = { meta: { source: OFFICERS_URL, pageUpdated, collectedOn: longDate(today) }, rows: ordered };
    const changed = writeJsonIfChanged(path, after);
    return { changed, flagged, before, after: changed ? after : before };
  } catch (error) {
    return { changed: false, failed: `Officer list not updated: ${error.message}`, flagged: [], before, after: before };
  }
}
