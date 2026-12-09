import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseMembers, collectMps } from './mps.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/mps.json', import.meta.url), 'utf8'));
const today = new Date('2026-12-09T06:00:00Z');
const answer = (json) => async () => new Response(JSON.stringify(json));

function savedFile(rows) {
  const path = join(mkdtempSync(join(tmpdir(), 'mps-')), 'mps.json');
  writeFileSync(path, JSON.stringify({ meta: {}, rows }));
  return path;
}

test('each sitting member keeps only name, party, state and constituency', () => {
  const rows = parseMembers(fixture);
  assert.equal(rows.length, 2);
  for (const row of rows) assert.deepEqual(Object.keys(row).sort(), ['constituency', 'name', 'party', 'partyShort', 'state']);
  assert.deepEqual(rows[0], { name: 'Dr. Bala Specimen', party: 'Other Party', partyShort: 'OP', state: 'Andhra Pradesh', constituency: 'Testapuram (SC)' });
});

test('a former member is left out', () => {
  assert.ok(!parseMembers(fixture).some((r) => r.name.includes('Former')));
});

test('personal details never reach the output', () => {
  const text = JSON.stringify(parseMembers(fixture));
  for (const secret of ['asha.example@example.invalid', '9000000001', '1 Fake Road', '01/01/1970']) assert.ok(!text.includes(secret), secret);
});

test('a changed response shape stops the collector', () => {
  assert.throws(() => parseMembers({ members: [] }), /layout/);
});

test('fewer members than the source says it has stops the collector', () => {
  assert.throws(() => parseMembers({ ...fixture, metaDatasDto: { totalElements: 545 } }), /545/);
});

test('an unreachable source leaves the saved file untouched', async () => {
  const path = savedFile([{ name: 'Kept' }]);
  const before = readFileSync(path, 'utf8');
  const result = await collectMps({ fetchImpl: async () => { throw new Error('503'); }, today, path });
  assert.match(result.failed, /503/);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('losing most members leaves the saved file untouched', async () => {
  const many = Array.from({ length: 10 }, (_, i) => ({ name: `M${i}`, state: 'Karnataka', constituency: `C${i}` }));
  const path = savedFile(many);
  const before = readFileSync(path, 'utf8');
  const result = await collectMps({ fetchImpl: answer(fixture), today, path });
  assert.match(result.failed, /remove/);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('a first collection is saved with its date', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'mps-')), 'mps.json');
  const result = await collectMps({ fetchImpl: answer(fixture), today, path });
  assert.equal(result.changed, true);
  const saved = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(saved.meta.collectedOn, '9 December 2026');
  assert.equal(saved.rows.length, 2);
});

test('a state name the site does not know is kept as printed and flagged', async () => {
  const odd = structuredClone(fixture);
  odd.membersDtoList[0].stateName = 'Dadra and Nagar Haveli and Daman and Diu';
  const path = join(mkdtempSync(join(tmpdir(), 'mps-')), 'mps.json');
  const result = await collectMps({ fetchImpl: answer(odd), today, path });
  assert.ok(result.flagged.some((f) => f.includes('Dadra and Nagar Haveli and Daman and Diu')));
  assert.ok(JSON.parse(readFileSync(path, 'utf8')).rows.some((r) => r.state === 'Dadra and Nagar Haveli and Daman and Diu'));
});
