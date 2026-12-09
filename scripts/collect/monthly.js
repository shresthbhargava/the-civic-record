// Monthly collection: the pincode directory. Needs DATA_GOV_IN_API_KEY. Writes public/data/pincodes/
// and .collect/pr-body.md, and exits with 1 when the source failed, leaving the saved files untouched.
import { mkdirSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { collectPincodes, fetchPincodeRecords, summarisePincodes } from './pincodes.js';

const result = await collectPincodes({ fetchRecords: () => fetchPincodeRecords({ apiKey: process.env.DATA_GOV_IN_API_KEY }) });
const parts = [];
if (result.failed) parts.push('## Could not update', `- ${result.failed}`, '');
if (result.flagged.length) parts.push('## Check these', ...result.flagged.map((f) => `- ${f}`), '');
if (!result.failed) parts.push('## Pincodes by state', summarisePincodes(result.before, result.after), '');
parts.push('Nothing here is live until this pull request is merged.');
const body = parts.join('\n');
mkdirSync('.collect', { recursive: true });
writeFileSync('.collect/pr-body.md', `${body}\n`);
console.log(body);
if (result.failed) process.exitCode = 1;
