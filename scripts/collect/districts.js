// District Collectors (also called District Magistrate or Deputy Commissioner), for every district.
// Districts come from the government's own directory of websites (igod.gov.in, run by NIC). Names come
// from each district's official website, from its "Who's Who" page, at an address kept in the reviewed
// list district-sites.json: the weekly run never guesses a website. Only the name and the designation
// are read; the email, address and phone columns never are.
import { SITE_STATES, fetchOfficial, siteStateName, readJson, writeJsonIfChanged, longDate, htmlText } from './lib.js';
import { isHead, tidyHead } from './heads.js';
import { readStateLists, districtKey } from './state-lists.js';

export const DIRECTORY_URL = 'https://igod.gov.in/sg/district/states';
export const GENERIC_POST = 'District Collector / District Magistrate';
const SITES = new URL('./district-sites.json', import.meta.url);

export function parseDistrictList(html) {
  const total = Number(html.match(/(\d+)\s*Results/)?.[1] ?? NaN);
  const names = [...html.matchAll(/<div class="search-title">([^<]+)<\/div>/g)].map((m) => htmlText(m[1]));
  return { total, names };
}

export function parseWhosWho(html) {
  const title = htmlText(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  if (!/who['’]?s who/i.test(title)) throw new Error(`not a Who's Who page (title: "${title.slice(0, 60)}")`);
  for (const [, table] of html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)) {
    // Columns come from the table's own headings where it has them
    const headings = [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => htmlText(m[1]).toLowerCase());
    const nameCol = headings.indexOf('name');
    const postCol = headings.findIndex((h) => h.startsWith('designation'));
    for (const [, row] of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const all = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => htmlText(c[1]));
      let name;
      let post;
      if (nameCol >= 0 && postCol >= 0) {
        [name, post] = [all[nameCol] ?? '', all[postCol] ?? ''];
        if (!isHead(post)) continue;
      } else {
        // No headings: the name must be the cell right before the designation
        const cells = all.filter(Boolean);
        const k = cells.findIndex(isHead);
        if (k < 1) continue;
        [name, post] = [cells[k - 1], cells[k]];
      }
      return tidyHead(name, post);
    }
  }
  return null;
}

// The directory lists the merged territory; the site keeps its two former territories apart
export function siteStateForDistrict(directoryState, district) {
  if (/dadra.*daman/i.test(directoryState)) return /dadra/i.test(district) ? 'Dadra and Nagar Haveli' : 'Daman and Diu';
  return siteStateName(directoryState);
}

// The state part of district website addresses, where a state uses its own (for example x.rajasthan.gov.in)
const STATE_DOMAIN = {
  'Andhra Pradesh': 'ap', Assam: 'assam', Odisha: 'odisha', Rajasthan: 'rajasthan', Telangana: 'telangana', Delhi: 'delhi',
  Chhattisgarh: 'cg', 'West Bengal': 'wb', 'Himachal Pradesh': 'hp', Haryana: 'haryana', Meghalaya: 'meghalaya',
  Mizoram: 'mizoram', Ladakh: 'ladakh', Kerala: 'kerala', Goa: 'goa', Maharashtra: 'maharashtra', Karnataka: 'karnataka',
  Sikkim: 'sikkim', Puducherry: 'py', Punjab: 'punjab', 'Jammu and Kashmir': 'jk', Jharkhand: 'jharkhand', 'Tamil Nadu': 'tn',
};

/** Addresses to try, once, when looking for a district's official website (find-district-sites.js) */
export function candidateSites(state, district) {
  const s = district.toLowerCase().replace(/[^a-z]/g, '');
  const st = STATE_DOMAIN[state];
  const hosts = [`${s}.nic.in`, st && `${s}.${st}.gov.in`, `${s}.gov.in`, st && `${s}${st}.nic.in`, `${s}district.nic.in`].filter(Boolean);
  return hosts.flatMap((h) => [`https://${h}/whos-who/`, `https://${h}/en/whos-who/`]);
}

export async function listDistricts(fetchImpl = fetch) {
  const states = [...(await fetchOfficial(DIRECTORY_URL, { fetchImpl })).matchAll(
    /href="https:\/\/igod\.gov\.in\/sg\/([A-Z]{2})\/E042\/organizations"[^>]*>\s*([^<]+)</g,
  )].map((m) => ({ code: m[1], name: htmlText(m[2]) }));
  if (states.length === 0) throw new Error('The district directory layout has changed: no states listed');
  const out = [];
  for (const { code, name } of states) {
    const base = `https://igod.gov.in/sg/${code}/E042/organizations`;
    const { total, names } = parseDistrictList(await fetchOfficial(base, { fetchImpl }));
    if (!Number.isFinite(total)) throw new Error(`The district directory layout has changed for ${name}`);
    while (names.length < total) {
      const more = parseDistrictList(await fetchOfficial(`${base}_more/${names.length}/5`, { fetchImpl })).names;
      if (!more.length) break;
      names.push(...more);
    }
    if (names.length < total) throw new Error(`The directory says ${name} has ${total} districts but listed ${names.length}`);
    for (const district of names) out.push({ directoryState: name, district });
  }
  return out;
}

export async function collectDistricts({
  fetchImpl = fetch, today = new Date(), path = 'public/data/districts.json', sitesPath = SITES, concurrency = 8,
  stateLists = readStateLists,
} = {}) {
  const before = readJson(path);
  const old = before?.rows ?? {};
  try {
    const sites = readJson(sitesPath) ?? {};
    const flagged = [];
    const unreadable = [];
    const rows = {};
    const queue = [];
    for (const { directoryState, district } of await listDistricts(fetchImpl)) {
      const state = siteStateForDistrict(directoryState, district);
      if (!SITE_STATES.includes(state ?? '')) { flagged.push(`${directoryState}: not a state or territory the site knows, so left out`); continue; }
      const key = `${district}, ${state}`;
      rows[key] = { state, district, post: GENERIC_POST, name: null, source: null };
      if (sites[key]) queue.push(key);
    }
    const work = async () => {
      while (queue.length) {
        const key = queue.shift();
        try {
          const found = parseWhosWho(await fetchOfficial(sites[key], { fetchImpl }));
          if (!found) { flagged.push(`${key}: no Collector or District Magistrate row could be read safely`); }
          if (found) rows[key] = { ...rows[key], ...found, source: sites[key] };
          else if (old[key]?.name) rows[key] = old[key];
        } catch (error) {
          unreadable.push(key);
          if (old[key]) rows[key] = old[key];
          void error;
        }
      }
    };
    await Promise.all(Array.from({ length: concurrency }, work));

    // States published together on one official list: those names take precedence over district pages
    const lists = await stateLists({ fetchImpl });
    for (const { state, error } of lists.failed) {
      flagged.push(`${state}: the state-wide list could not be read (${error}); last good names kept`);
      for (const key of Object.keys(rows)) if (rows[key].state === state && old[key]?.name) rows[key] = old[key];
    }
    for (const [state, heads] of Object.entries(lists.found)) {
      for (const key of Object.keys(rows)) {
        if (rows[key].state !== state) continue;
        const head = heads[districtKey(rows[key].district)];
        if (head) rows[key] = { ...rows[key], ...head };
        else if (old[key]?.name) rows[key] = old[key]; // missing from this week's list: keep the last good name
      }
    }
    if (unreadable.length) flagged.push(`${unreadable.length} district site(s) could not be read; last good entries kept: ${unreadable.sort().join('; ')}`);

    const namedBefore = Object.values(old).filter((r) => r.name).length;
    const namedAfter = Object.values(rows).filter((r) => r.name).length;
    if (namedBefore && (namedBefore - namedAfter) / namedBefore > 0.25) {
      return { changed: false, failed: `District list not updated: it would lose ${namedBefore - namedAfter} of ${namedBefore} names`, flagged, before, after: before };
    }
    const ordered = Object.fromEntries(Object.entries(rows).sort(([a], [b]) => a.localeCompare(b)));
    const after = { meta: { source: DIRECTORY_URL, collectedOn: longDate(today) }, rows: ordered };
    const changed = writeJsonIfChanged(path, after);
    return { changed, flagged, before, after: changed ? after : before };
  } catch (error) {
    return { changed: false, failed: `District list not updated: ${error.message}`, flagged: [], before, after: before };
  }
}
