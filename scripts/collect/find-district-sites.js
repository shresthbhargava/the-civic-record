// Run by hand, not by the weekly robot: looks for the official website of each district that has none
// in district-sites.json, and adds an address only when its Who's Who page shows a Collector row with a
// name. Review the additions (git diff) before committing; the weekly run reads only this list.
//   node scripts/collect/find-district-sites.js
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fetchOfficial, readJson } from './lib.js';
import { listDistricts, siteStateForDistrict, candidateSites, parseWhosWho } from './districts.js';

const path = fileURLToPath(new URL('./district-sites.json', import.meta.url));
const sites = readJson(path) ?? {};
const todo = (await listDistricts()).map(({ directoryState, district }) => {
  const state = siteStateForDistrict(directoryState, district);
  return { key: `${district}, ${state}`, state, district };
}).filter((d) => d.state && !sites[d.key]);

const added = [];
const work = async () => {
  while (todo.length) {
    const d = todo.shift();
    for (const url of candidateSites(d.state, d.district)) {
      try {
        if (parseWhosWho(await fetchOfficial(url, { timeoutMs: 20000 }))?.name) { sites[d.key] = url; added.push(`${d.key}: ${url}`); break; }
      } catch { /* not this address */ }
    }
  }
};
await Promise.all(Array.from({ length: 12 }, work));
const sorted = Object.fromEntries(Object.entries(sites).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${added.length} added, ${Object.keys(sorted).length} districts with a website\n${added.sort().join('\n')}`);
