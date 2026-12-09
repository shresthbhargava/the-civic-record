import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPincodeFiles, summarisePincodes, collectPincodes, fetchPincodeRecords } from './pincodes.js';

test('the directory is read page by page until the total is reached', async () => {
  const offsets = [];
  const fetchImpl = async (url) => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    offsets.push(offset);
    const n = offset === 0 ? 1000 : 5;
    return new Response(JSON.stringify({ total: 1005, records: Array.from({ length: n }, () => ({ officename: 'O', district: 'D' })) }));
  };
  const all = await fetchPincodeRecords({ apiKey: 'k', fetchImpl, pauseMs: 0 });
  assert.equal(all.length, 1005);
  assert.deepEqual(offsets, [0, 1000]);
});

test('an answer without a total is a layout change', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ records: [] }));
  await assert.rejects(fetchPincodeRecords({ apiKey: 'k', fetchImpl, pauseMs: 0 }), /layout/);
});

test('the API key never appears in an error', async () => {
  const fetchImpl = async () => new Response('no', { status: 403 });
  await assert.rejects(fetchPincodeRecords({ apiKey: 'secret123', fetchImpl, pauseMs: 0 }), (e) => !e.message.includes('secret123'));
});

const fixture = JSON.parse(readFileSync(new URL('./fixtures/pincodes.json', import.meta.url), 'utf8'));
const today = new Date('2026-12-09T06:00:00Z');

test('a pincode with two offices gives two entries', () => {
  const { states } = buildPincodeFiles(fixture.records);
  assert.equal(states.karnataka['560001'].length, 2);
  assert.deepEqual(states.karnataka['560001'][0], { district: 'Sample District', office: 'Sample Nagar S.O', state: 'Karnataka' });
});

test('a pincode in two states lists both under its prefix', () => {
  const { index, states } = buildPincodeFiles(fixture.records);
  assert.deepEqual(index['403'], ['goa', 'maharashtra']);
  assert.ok(states.goa['403999'] && states.maharashtra['403999']);
});

test('a state name in capitals matches the site name', () => {
  const { states } = buildPincodeFiles(fixture.records);
  assert.equal(states.delhi['110001'][0].state, 'Delhi');
});

test('an unknown state is reported, not guessed', () => {
  const { unmatched, index } = buildPincodeFiles(fixture.records);
  assert.deepEqual(unmatched, ['ATLANTIS']);
  assert.equal(index['999'], undefined);
});

test('only district, office and state are kept', () => {
  const text = JSON.stringify(buildPincodeFiles(fixture.records));
  for (const dropped of ['Made-up Circle', 'latitude', '12.9', 'officetype']) assert.ok(!text.includes(dropped), dropped);
});

const records = (state, n, start = 0) => Array.from({ length: n }, (_, i) => ({
  officename: `Office ${i}`, pincode: String(560000 + start + i), district: 'D', statename: state,
}));

function savedDir(state, n) {
  const dir = mkdtempSync(join(tmpdir(), 'pins-'));
  const { states, index } = buildPincodeFiles(records(state, n));
  for (const [slug, rows] of Object.entries(states)) writeFileSync(join(dir, `${slug}.json`), JSON.stringify({ meta: {}, rows }));
  writeFileSync(join(dir, 'index.json'), JSON.stringify({ meta: {}, rows: index }));
  return dir;
}

test('a state dropping from 100 to 60 pincodes keeps its old file and is reported', async () => {
  const dir = savedDir('KARNATAKA', 100);
  const before = readFileSync(join(dir, 'karnataka.json'), 'utf8');
  const result = await collectPincodes({ fetchRecords: async () => records('KARNATAKA', 60), today, dir });
  assert.equal(readFileSync(join(dir, 'karnataka.json'), 'utf8'), before);
  assert.ok(result.flagged.some((f) => f.includes('Karnataka')));
});

test('an unreachable source leaves every file untouched', async () => {
  const dir = savedDir('KARNATAKA', 10);
  const before = readFileSync(join(dir, 'index.json'), 'utf8');
  const result = await collectPincodes({ fetchRecords: async () => { throw new Error('refused'); }, today, dir });
  assert.match(result.failed, /refused/);
  assert.equal(readFileSync(join(dir, 'index.json'), 'utf8'), before);
});

test('a first collection writes each state and the index', async () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'pins-')), 'pincodes');
  mkdirSync(dir);
  const result = await collectPincodes({ fetchRecords: async () => fixture.records, today, dir });
  assert.equal(result.changed, true);
  const delhi = JSON.parse(readFileSync(join(dir, 'delhi.json'), 'utf8'));
  assert.equal(delhi.meta.collectedOn, '9 December 2026');
  assert.ok(delhi.rows['110001']);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')).rows['110'], ['delhi']);
});

test('the summary counts changes per state and caps examples at 20', () => {
  const before = { karnataka: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(560000 + i), [{ district: 'Old', office: 'O', state: 'Karnataka' }]])) };
  const after = { karnataka: Object.fromEntries(Array.from({ length: 33 }, (_, i) => [String(560000 + i), [{ district: 'New', office: 'O', state: 'Karnataka' }]])) };
  const text = summarisePincodes(before, after);
  assert.match(text, /Karnataka: 30 changed, 3 added, 0 removed/);
  assert.equal((text.match(/^ {2}- /gm) ?? []).length, 20);
});

test('paging continues when the source returns smaller pages than asked', async () => {
  const fetchImpl = async (url) => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    const n = Math.max(0, Math.min(500, 1200 - offset));
    return new Response(JSON.stringify({ total: 1200, records: Array.from({ length: n }, () => ({ officename: 'O', district: 'D' })) }));
  };
  assert.equal((await fetchPincodeRecords({ apiKey: 'k', fetchImpl, pauseMs: 0 })).length, 1200);
});

test('fewer records than the stated total is an error', async () => {
  const fetchImpl = async (url) => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    return new Response(JSON.stringify({ total: 5000, records: offset === 0 ? Array.from({ length: 10 }, () => ({ officename: 'O', district: 'D' })) : [] }));
  };
  await assert.rejects(fetchPincodeRecords({ apiKey: 'k', fetchImpl, pauseMs: 0 }), /5000/);
});

test('records without district or office names are a layout change', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ total: 2, records: [{ pincode: '110001', statename: 'DELHI' }, { pincode: '110002', statename: 'DELHI' }] }));
  await assert.rejects(fetchPincodeRecords({ apiKey: 'k', fetchImpl, pauseMs: 0 }), /layout/);
});

test('an office name that looks like a spam word does not stop the job', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ total: 1, records: [{ officename: 'Judi B.O', district: 'D', pincode: '560001', statename: 'KARNATAKA' }] }));
  assert.equal((await fetchPincodeRecords({ apiKey: 'k', fetchImpl, pauseMs: 0 })).length, 1);
});

test('pincode files are written without indentation', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pins-'));
  await collectPincodes({ fetchRecords: async () => fixture.records, today, dir });
  assert.ok(!readFileSync(join(dir, 'delhi.json'), 'utf8').includes('\n  '));
});
