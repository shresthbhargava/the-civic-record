// Delhi's MCD zones, from public/data/delhi-mcd.json (written by scripts/collect/mcd.js from MCD's own
// "Know Your Zone" colony list and zone contact pages, and changed only through a reviewed pull request).

const words = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Colonies whose name contains the search, best matches first (names that start with it) */
export function findColonies(data, query, limit = 8) {
  const q = words(query);
  if (q.replace(/ /g, '').length < 3 || !data?.colonies) return [];
  const qJoined = q.replace(/ /g, '');
  const found = [];
  for (const [colony, zone] of data.colonies) {
    const name = words(colony);
    const at = name.replace(/ /g, '').indexOf(qJoined);
    if (name.includes(q) || at >= 0) found.push({ colony, zone, starts: name.startsWith(q) || at === 0 });
  }
  return found.sort((a, b) => Number(b.starts) - Number(a.starts) || a.colony.localeCompare(b.colony))
    .slice(0, limit).map(({ colony, zone }) => ({ colony, zone }));
}

export const zoneHead = (data, zone) => data?.rows?.[zone] ?? { zone, post: `Deputy Commissioner, ${zone} Zone`, name: null };

let loading = null;
export function loadMcd() {
  loading ??= fetch('/data/delhi-mcd.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((data) => {
      if (!data) loading = null; // a failed download is tried again next time
      return data;
    });
  return loading;
}
