// Weekly collection: state grievance officers, MPs, District Collectors and Delhi's MCD zones. Writes the data files, src/data/checked.json
// (when each source last matched) and .collect/pr-body.md, and exits with 1 when any source failed,
// after saving whatever did succeed. Every file it writes reaches the site only through review.
import { mkdirSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { collectOfficers } from './officers.js';
import { collectMps } from './mps.js';
import { collectDistricts } from './districts.js';
import { collectMcd } from './mcd.js';
import { recordChecks } from './checked.js';
import { summarise } from './summary.js';

const results = [
  { key: 'officers', label: 'State grievance officers', ...(await collectOfficers()) },
  { key: 'mps', label: 'Members of Parliament', ...(await collectMps()) },
  { key: 'districts', label: 'District Collectors', ...(await collectDistricts()) },
  { key: 'mcd', label: 'Delhi MCD zones', ...(await collectMcd()) },
];
const stale = recordChecks(results);
let body = summarise([...results, { label: 'Freshness', flagged: stale }]);
if (body === 'No changes.') {
  // Only the "checked" dates may have moved: say so, so the pull request is a one-click merge
  body = 'No names or posts changed. This only renews the "checked" dates shown on the site.\n\nNothing here is live until this pull request is merged.';
}
mkdirSync('.collect', { recursive: true });
writeFileSync('.collect/pr-body.md', `${body}\n`);
console.log(body);
if (results.some((r) => r.failed)) process.exitCode = 1;
