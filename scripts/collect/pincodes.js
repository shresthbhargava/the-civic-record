// Pincode → district and post office, from India Post's "All India Pincode Directory" on data.gov.in
// (Government Open Data Licence – India). Resource 5c2f62fe-5afa-4119-a499-fec9d604d5bd; record fields:
// circlename, regionname, divisionname, officename, pincode, officetype, delivery, district, statename,
// latitude, longitude. Only officename, pincode, district and statename are read.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fetchOfficial, siteStateName, guardRemovals, readJson, writeJsonIfChanged, longDate } from './lib.js';

export const PINCODE_SOURCE = 'https://www.data.gov.in/catalog/all-india-pincode-directory-through-webservice';
const RESOURCE = 'https://api.data.gov.in/resource/5c2f62fe-5afa-4119-a499-fec9d604d5bd';
const PAGE = 1000;

const slugOf = (state) => state.toLowerCase().replace(/\s+/g, '-');
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export async function fetchPincodeRecords({ apiKey, fetchImpl = fetch, pauseMs = 1000 } = {}) {
  if (!apiKey) throw new Error('DATA_GOV_IN_API_KEY is not set');
  const hide = (text) => text.replaceAll(apiKey, '***').replaceAll(encodeURIComponent(apiKey), '***');
  const all = [];
  let total;
  // The next offset is what has arrived so far, so a source that caps its pages is still read in full
  for (;;) {
    const url = `${RESOURCE}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=${PAGE}&offset=${all.length}`;
    const page = JSON.parse(await fetchOfficial(url, { fetchImpl, timeoutMs: 60000, spamCheck: false }).catch((error) => {
      throw new Error(hide(error.message));
    }));
    if (!Array.isArray(page.records) || page.total == null || !Number.isFinite(Number(page.total))) {
      throw new Error('The pincode data layout has changed');
    }
    total = Number(page.total);
    all.push(...page.records);
    if (page.records.length === 0 || all.length >= total) break;
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
  if (all.length < total) throw new Error(`The pincode directory says it has ${total} records but returned ${all.length}`);
  const named = all.filter((r) => clean(r.officename) && clean(r.district ?? r.districtname)).length;
  if (named < all.length / 2) throw new Error('The pincode data layout has changed: most records have no office or district name');
  return all;
}

export function buildPincodeFiles(records) {
  const states = {};
  const prefixes = {};
  const unmatched = new Set();
  for (const record of records) {
    const pincode = clean(record.pincode);
    if (!/^\d{6}$/.test(pincode)) continue;
    const state = siteStateName(clean(record.statename));
    if (!state) { unmatched.add(clean(record.statename)); continue; }
    const slug = slugOf(state);
    const entry = { district: clean(record.district ?? record.districtname), office: clean(record.officename), state };
    const list = ((states[slug] ??= {})[pincode] ??= []);
    if (!list.some((e) => e.office === entry.office && e.district === entry.district)) list.push(entry);
    (prefixes[pincode.slice(0, 3)] ??= new Set()).add(slug);
  }
  const index = Object.fromEntries(Object.entries(prefixes).map(([p, slugs]) => [p, [...slugs].sort()]));
  return { index, states, unmatched: [...unmatched].sort() };
}

const indexOf = (states) => {
  const prefixes = {};
  for (const [slug, rows] of Object.entries(states)) {
    for (const pincode of Object.keys(rows)) (prefixes[pincode.slice(0, 3)] ??= new Set()).add(slug);
  }
  return Object.fromEntries(Object.entries(prefixes).sort().map(([p, s]) => [p, [...s].sort()]));
};

function savedStates(dir) {
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json')
    .map((f) => [f.slice(0, -5), readJson(join(dir, f)).rows]));
}

export async function collectPincodes({ fetchRecords, today = new Date(), dir = 'public/data/pincodes' } = {}) {
  const before = savedStates(dir);
  try {
    const { states, unmatched } = buildPincodeFiles(await fetchRecords());
    if (Object.keys(states).length === 0) throw new Error('the source returned nothing');
    const flagged = unmatched.map((s) => `${s}: not a state or territory the site knows, so left out`);
    const after = {};
    for (const slug of new Set([...Object.keys(before), ...Object.keys(states)])) {
      const name = Object.values(states[slug] ?? before[slug])[0]?.[0]?.state ?? slug;
      if (!states[slug]) { after[slug] = before[slug]; flagged.push(`${name}: missing from the source, last good file kept`); continue; }
      const guard = before[slug] ? guardRemovals(Object.keys(before[slug]), Object.keys(states[slug])) : { ok: true };
      if (!guard.ok) { after[slug] = before[slug]; flagged.push(`${name}: not updated, ${guard.reason}`); continue; }
      after[slug] = states[slug];
    }
    const meta = { source: PINCODE_SOURCE, collectedOn: longDate(today) };
    let changed = false;
    // Compact, because the largest states have tens of thousands of offices and phones download these
    const compact = { compact: true };
    for (const [slug, rows] of Object.entries(after)) changed = writeJsonIfChanged(join(dir, `${slug}.json`), { meta, rows }, 'rows', compact) || changed;
    changed = writeJsonIfChanged(join(dir, 'index.json'), { meta, rows: indexOf(after) }, 'rows', compact) || changed;
    return { changed, flagged, before, after };
  } catch (error) {
    return { changed: false, failed: `Pincode directory not updated: ${error.message}`, flagged: [], before, after: before };
  }
}

const describe = (entries) => entries.map((e) => `${e.office} (${e.district})`).join('; ');

export function summarisePincodes(before, after) {
  const out = [];
  for (const slug of [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].sort()) {
    const old = before?.[slug] ?? {};
    const next = after?.[slug] ?? {};
    const lines = [];
    let changed = 0; let added = 0; let removed = 0;
    for (const [pin, entries] of Object.entries(next)) {
      if (!old[pin]) { added += 1; lines.push(`${pin}: added, ${describe(entries)}`); }
      else if (JSON.stringify(old[pin]) !== JSON.stringify(entries)) { changed += 1; lines.push(`${pin}: ${describe(old[pin])} → ${describe(entries)}`); }
    }
    for (const [pin, entries] of Object.entries(old)) if (!next[pin]) { removed += 1; lines.push(`${pin}: removed, was ${describe(entries)}`); }
    if (!lines.length) continue;
    const name = Object.values(next)[0]?.[0]?.state ?? Object.values(old)[0]?.[0]?.state ?? slug;
    out.push(`- ${name}: ${changed} changed, ${added} added, ${removed} removed`, ...lines.slice(0, 20).map((l) => `  - ${l}`));
  }
  return out.length ? out.join('\n') : 'No changes.';
}
