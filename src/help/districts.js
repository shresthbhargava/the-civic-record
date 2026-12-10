// District Collectors, from public/data/districts.json (written by scripts/collect/districts.js and
// changed only through a reviewed pull request). Name and post only, from each district's official website.

export const districtsIn = (data, state) => Object.values(data?.rows ?? {})
  .filter((row) => row.state === state)
  .sort((a, b) => a.district.localeCompare(b.district));

let loading = null;
/** The site's own district file, loaded once when a state is chosen */
export function loadDistricts() {
  loading ??= fetch('/data/districts.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((data) => {
      if (!data) loading = null; // a failed download is tried again next time
      return data;
    });
  return loading;
}
