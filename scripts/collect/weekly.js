// Weekly collection: state grievance officers and MPs. Writes the data files and .collect/pr-body.md,
// and exits with 1 when any source failed, after saving whatever did succeed.
import { mkdirSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { collectOfficers } from './officers.js';
import { collectMps } from './mps.js';
import { summarise } from './summary.js';

const results = [
  { label: 'State grievance officers', ...(await collectOfficers()) },
  { label: 'Members of Parliament', ...(await collectMps()) },
];
const body = summarise(results);
mkdirSync('.collect', { recursive: true });
writeFileSync('.collect/pr-body.md', `${body}\n`);
console.log(body);
if (results.some((r) => r.failed)) process.exitCode = 1;
