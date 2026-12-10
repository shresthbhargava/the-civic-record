// States whose district heads are published together on one official source, read in one go:
//   Delhi     – Revenue Department, list of District Magistrates
//   Odisha    – State portal, "District Officials"
//   Rajasthan – the API behind every district website (one call per district, codes in rajasthan-codes.json)
//   Assam     – the District Commissioner card on each district home page (addresses in assam-sites.json)
// Only the name and the post are read. These sources also print phone numbers, emails, addresses and,
// for Rajasthan, dates of birth and home towns: none of that is read or kept.
import { fetchOfficial, readJson, htmlText } from './lib.js';
import { isHead, tidyHead } from './heads.js';

export const DELHI_URL = 'https://revenue.delhi.gov.in/revenue/list-dc-districts';
export const ODISHA_URL = 'https://odisha.gov.in/en/state-portal-district-officials';
const RAJASTHAN_API = 'https://districtfrontwebapi.rajasthan.gov.in//PublicPortal/DepartmentWebsite/GetDepartmentContactDetail';
const RAJASTHAN_ADMINISTRATION = 30261; // the "District Administration" contact list on every district site
const RAJASTHAN_CODES = new URL('./rajasthan-codes.json', import.meta.url);
const ASSAM_SITES = new URL('./assam-sites.json', import.meta.url);

/** "South-West" and "South West", "ANUGOLA" and "Anugola" are the same district */
export const districtKey = (name) => String(name).toLowerCase().replace(/[^a-z]/g, '');

function tables(html) {
  return [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)].map(([, table]) => ({
    headings: [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => htmlText(m[1])),
    rows: [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
      .map(([, row]) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => htmlText(c[1])))
      .filter((cells) => cells.length),
  }));
}

export function parseDelhiList(html) {
  const table = tables(html).find((t) => t.headings[0] === 'Name of the officer with Designation');
  if (!table) throw new Error('The Delhi list layout has changed: no "Name of the officer with Designation" column');
  return table.rows.flatMap(([cell]) => {
    // "Ms. Asha Specimen, IAS, DM (North)"
    const m = cell.match(/^(.*?)[\s,]*\bDM\s*\(([^)]+)\)\s*$/);
    if (!m) return [];
    const head = tidyHead(m[1], `District Magistrate (${m[2].trim()})`);
    return head ? [{ district: m[2].trim(), ...head }] : [];
  });
}

export function parseOdishaList(html) {
  const want = ['District', 'Name', 'Designation'];
  const table = tables(html).find((t) => want.every((h) => t.headings.includes(h)));
  if (!table) throw new Error('The Odisha list layout has changed: no District, Name and Designation columns');
  const [d, n, p] = want.map((h) => table.headings.indexOf(h));
  const heads = table.rows.flatMap((cells) => {
    if (!isHead(cells[p] ?? '')) return [];
    const head = tidyHead(cells[n], cells[p]);
    return head ? [{ district: cells[d], ...head }] : [];
  });
  return { heads, hasNext: /<a\b[^>]*\brel="next"/.test(html) };
}

export function parseRajasthanContacts(json) {
  const rows = JSON.parse(json)?.Data?.Data;
  if (!Array.isArray(rows)) throw new Error('The Rajasthan district API layout has changed');
  const row = rows.find((r) => isHead(String(r.DesignationName ?? '').trim()));
  return row ? tidyHead(row.OfficerName, String(row.DesignationName).trim()) : null;
}

export function parseAssamHome(html) {
  const title = htmlText(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  if (!/government of assam/i.test(title)) throw new Error(`not an Assam government page (title: "${title.slice(0, 60)}")`);
  // Only the two District Commissioner cards; the "Website Information Manager" box is not the head
  const card = html.match(/swf_deputy_commissioner[\s\S]*?<h6>([\s\S]*?)<\/h6>\s*<p>([\s\S]*?)<\/p>/)
    ?? html.match(/<p class="card-text">([\s\S]*?)<\/p>\s*<p class="card-text-small">([\s\S]*?)<\/p>/);
  if (!card) return null;
  const post = htmlText(card[2]);
  return isHead(post) ? tidyHead(htmlText(card[1]), post) : null;
}

// A few requests at a time: some state servers stop answering when asked for many pages at once
async function eachLimited(items, limit, task) {
  const queue = [...items];
  await Promise.all(Array.from({ length: limit }, async () => {
    while (queue.length) await task(queue.shift());
  }));
}

// One retry after a pause, for servers that drop a request now and then
const once = async (read, pauseMs) => {
  try { return await read(); } catch {
    await new Promise((r) => setTimeout(r, pauseMs));
    return read();
  }
};

const byDistrict = (heads, source) => Object.fromEntries(heads.map(({ district, name, post }) => [districtKey(district), { name, post, source }]));

const READERS = {
  async Delhi({ fetchImpl }) {
    return byDistrict(parseDelhiList(await fetchOfficial(DELHI_URL, { fetchImpl })), DELHI_URL);
  },
  async Odisha({ fetchImpl }) {
    const heads = [];
    for (let page = 0; page < 10; page += 1) {
      const { heads: more, hasNext } = parseOdishaList(await fetchOfficial(`${ODISHA_URL}?page=${page}`, { fetchImpl }));
      heads.push(...more);
      if (!hasNext) break;
    }
    return byDistrict(heads, ODISHA_URL);
  },
  async Rajasthan({ fetchImpl, rajasthanCodes, pauseMs }) {
    const out = {};
    await eachLimited(Object.entries(rajasthanCodes), 4, async ([district, { site, code }]) => {
      const body = await once(() => fetchOfficial(RAJASTHAN_API, {
        fetchImpl, spamCheck: false,
        postJson: { AdvanceSearchModel: { DepartmentCode: code, CategoryCode: RAJASTHAN_ADMINISTRATION, SearchKeyword: '' }, PageSize: 10000, IsPostBack: true, OrderByAsc: 1, Search: '', OrderBy: 'DisplayOrderNo', Page: 1 },
      }), pauseMs).catch(() => null);
      const head = body && parseRajasthanContacts(body);
      if (head) out[districtKey(district)] = { ...head, source: `https://${site}.rajasthan.gov.in/` };
    });
    return out;
  },
  async Assam({ fetchImpl, assamSites, pauseMs }) {
    const out = {};
    await eachLimited(Object.entries(assamSites), 4, async ([district, host]) => {
      // One district site being down does not stop the others
      const head = await once(() => fetchOfficial(`https://${host}/`, { fetchImpl, timeoutMs: 20000 }), pauseMs).then(parseAssamHome, () => null);
      if (head) out[districtKey(district)] = { ...head, source: `https://${host}/` };
    });
    return out;
  },
};

/** { found: { state: { districtKey: { name, post, source } } }, failed: [{ state, error }] } */
export async function readStateLists({
  fetchImpl = fetch, rajasthanCodes = readJson(RAJASTHAN_CODES) ?? {}, assamSites = readJson(ASSAM_SITES) ?? {}, pauseMs = 5000,
} = {}) {
  const found = {};
  const failed = [];
  // How many districts each source should give; a whole-state list should give at least one
  const expected = { Rajasthan: Object.keys(rajasthanCodes).length, Assam: Object.keys(assamSites).length };
  for (const [state, read] of Object.entries(READERS)) {
    try {
      const heads = await read({ fetchImpl, rajasthanCodes, assamSites, pauseMs });
      const got = Object.keys(heads).length;
      const want = expected[state] ?? 1;
      // A source that mostly failed is treated as down, so the last good names stay and it is flagged
      if (want > 0 && got < Math.ceil(want / 2)) throw new Error(`read only ${got} of ${want} districts`);
      if (got) found[state] = heads;
    } catch (error) {
      failed.push({ state, error: error.message });
    }
  }
  return { found, failed };
}
