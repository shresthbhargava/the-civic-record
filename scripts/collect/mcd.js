// Delhi, below district level: which MCD zone a colony is in, and who heads that zone.
// Colonies come from MCD's own "Know Your Zone" list on its portal; each is labelled with its zone.
// The zone head (Deputy Commissioner) comes from each zone's "Key Contacts" page on the same site.
// Only the name and post are read; those pages also print phone numbers and emails, which are not.
import { fetchOfficial, readJson, writeJsonIfChanged, longDate, htmlText, guardRemovals } from './lib.js';
import { tidyHead } from './heads.js';

const SITE = 'https://mcdonline.nic.in';
export const ZONES_URL = `${SITE}/portal/zones`;
export const ZONE_POST = 'Deputy Commissioner';

// MCD's 12 zones, and the spellings its pages use for them
const ZONES = {
  central: 'Central', citysp: 'City SP', civillines: 'Civil Lines', karolbagh: 'Karol Bagh', keshavpuram: 'Keshav Puram',
  najafgarh: 'Najafgarh', narela: 'Narela', rohini: 'Rohini', shahdaranorth: 'Shahdara North', shahdarasouth: 'Shahdara South',
  south: 'South', west: 'West',
};
const SPELLINGS = { civilline: 'civillines', northshahdara: 'shahdaranorth', southshahdara: 'shahdarasouth' };

/** "CITY S.P. ZONE", "City-SP Zone" → "City SP"; null for a zone MCD does not have */
export function zoneName(raw) {
  const key = String(raw).toLowerCase().replace(/\bzone\b/g, '').replace(/[^a-z]/g, '');
  return ZONES[SPELLINGS[key] ?? key] ?? null;
}

/** [[colony, zone]] from the colony list on MCD's portal */
export function parseColonies(html) {
  const select = html.match(/<select[^>]*\bid="colony"[^>]*>([\s\S]*?)<\/select>/)?.[1];
  if (!select) throw new Error('The MCD colony list layout has changed: no colony list found');
  return [...select.matchAll(/<option[^>]*>([\s\S]*?)<\/option>/g)].flatMap(([, label]) => {
    const m = htmlText(label).match(/^(.*\S)\s*\(([^()]*ZONE)\)$/i);
    const zone = m && zoneName(m[2]);
    return zone ? [[m[1], zone]] : [];
  });
}

/** [{ guid, zone }] from the zone menu */
export function parseZoneMenu(html) {
  const seen = new Map();
  for (const [, guid, label] of html.matchAll(/showSubMenu1\('[^']*','[^']*','([0-9a-f-]{36})','([^']+)'\)/g)) {
    const zone = zoneName(label);
    if (zone && !seen.has(zone)) seen.set(zone, { guid, zone });
  }
  return [...seen.values()];
}

/** { name } of the Deputy Commissioner on a zone's Key Contacts page, or null */
export function parseZoneHead(html) {
  // Zones print the head as a heading followed directly by the post, which may sit in its own tag:
  // <h3>Name</h3> Deputy Commissioner, <h3>Name</h3> <strong>Deputy Commissioner</strong>, <h1>Name</h1> <h3>Deputy Commissioner</h3>
  for (const [, rawName] of html.matchAll(/<h[1-4][^>]*>([^<]*)<\/h[1-4]>\s*(?:<(?:strong|b|h[1-4]|p)[^>]*>\s*)?Deputy Commissioner\b/gi)) {
    const head = tidyHead(htmlText(rawName), ZONE_POST);
    return head?.name ? { name: head.name } : null;
  }
  return null;
}

async function readZoneHead(fetchImpl, guid) {
  const menu = JSON.parse(await fetchOfficial(`${SITE}/portal/showSubMenu?menuguide=${guid}`, { fetchImpl, spamCheck: false }));
  const contacts = Object.values(menu).flat().find((item) => /key contacts?/i.test(item.menuName ?? ''));
  if (!contacts) return { found: false };
  const page = JSON.parse(await fetchOfficial(`${SITE}/portal/showContent?menuguide=${contacts.menuGuide}`, { fetchImpl, spamCheck: false }));
  return { found: true, head: parseZoneHead(page.menuName ?? page.menuContentHtml ?? '') };
}

export async function collectMcd({ fetchImpl = fetch, today = new Date(), path = 'public/data/delhi-mcd.json' } = {}) {
  const before = readJson(path);
  try {
    const colonies = parseColonies(await fetchOfficial(`${SITE}/portal`, { fetchImpl }));
    const guard = guardRemovals((before?.colonies ?? []).map(([c]) => c), colonies.map(([c]) => c));
    if (!guard.ok) return { changed: false, failed: `MCD colonies not updated: ${guard.reason}`, flagged: [], before, after: before };

    const flagged = [];
    const rows = {};
    const zones = parseZoneMenu(await fetchOfficial(ZONES_URL, { fetchImpl }));
    if (!zones.length) throw new Error("no zones found on MCD's zone page (has its layout changed?)");
    const keep = (zone, why) => {
      flagged.push(`${zone} zone: ${why}; last name kept`);
      if (before?.rows?.[zone]) rows[zone] = before.rows[zone];
    };
    for (const { guid, zone } of zones) {
      rows[zone] = { zone, post: `${ZONE_POST}, ${zone} Zone`, name: null };
      try {
        const { found, head } = await readZoneHead(fetchImpl, guid);
        if (head) rows[zone].name = head.name;
        else if (!found) flagged.push(`${zone} zone: no Key Contacts page`);
        else if (before?.rows?.[zone]?.name) keep(zone, 'the head could not be read from its Key Contacts page');
      } catch (error) {
        keep(zone, `contacts page could not be read (${error.message})`);
      }
    }
    const missing = Object.values(ZONES).filter((z) => !rows[z]);
    if (missing.length) flagged.push(`Zones missing from MCD's zone menu: ${missing.join(', ')}; saved rows kept`);
    for (const zone of missing) if (before?.rows?.[zone]) rows[zone] = before.rows[zone];

    const after = { meta: { source: ZONES_URL, collectedOn: longDate(today) }, rows, colonies };
    const changed = writeJsonIfChanged(path, after, ['rows', 'colonies'], { compact: true });
    const oldCount = before?.colonies?.length ?? 0;
    if (changed && oldCount !== colonies.length) flagged.push(`MCD colony list: ${oldCount} → ${colonies.length} colonies`);
    return { changed, flagged, before, after: changed ? after : before };
  } catch (error) {
    return { changed: false, failed: `MCD zones not updated: ${error.message}`, flagged: [], before, after: before };
  }
}
