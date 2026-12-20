// Lok Sabha members, from public/data/mps.json (written by scripts/collect/mps.js and changed only
// through a reviewed pull request). The site shows the name and post only, so the party is left out here.

// The official list joins these two, which the site lists separately; each is one constituency
const MERGED = 'Dadra and Nagar Haveli and Daman and Diu';
const PARTS = ['Dadra and Nagar Haveli', 'Daman and Diu'];

export const seatsIn = (data, state) => (data?.rows ?? [])
  .filter((row) => (PARTS.includes(state) ? row.state === MERGED && row.constituency === state : row.state === state))
  .map(({ constituency, name }) => ({ constituency, name }))
  .sort((a, b) => a.constituency.localeCompare(b.constituency));

let loading = null;
export function loadMps() {
  loading ??= fetch('/data/mps.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((data) => {
      if (!data) loading = null; // a failed download is tried again next time
      return data;
    });
  return loading;
}
