import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  SITE_STATES, fetchOfficial, siteStateName, isTitleLike, hasContactDetail, guardRemovals, writeJsonIfChanged,
} from './lib.js';

const answer = (body, status = 200) => async () => new Response(body, { status });

test('there are 37 site states, including Ladakh', () => {
  assert.equal(SITE_STATES.length, 37);
  assert.ok(SITE_STATES.includes('Ladakh'));
});

test('a host outside the official list is never fetched', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return new Response('x'); };
  await assert.rejects(fetchOfficial('https://example.com/', { fetchImpl }), /not allowed/);
  assert.equal(called, false);
});

test('government domains are allowed, look-alikes are not', async () => {
  const ok = answer('<p>ok</p>');
  assert.equal(await fetchOfficial('https://jalaun.nic.in/whos-who/', { fetchImpl: ok }), '<p>ok</p>');
  assert.equal(await fetchOfficial('https://pune.gov.in/whos-who/', { fetchImpl: ok }), '<p>ok</p>');
  await assert.rejects(fetchOfficial('https://nic.in.example.com/', { fetchImpl: ok }), /not allowed/);
  await assert.rejects(fetchOfficial('https://fakegov.in/', { fetchImpl: ok }), /not allowed/);
});

test('a page showing gambling spam is rejected', async () => {
  await assert.rejects(
    fetchOfficial('https://pgportal.gov.in/x', { fetchImpl: answer('<p>Daftar Slot Gacor hari ini</p>') }), /spam/);
});

test('a refused request is an error naming the status', async () => {
  await assert.rejects(fetchOfficial('https://sansad.in/x', { fetchImpl: answer('no', 403) }), /403/);
});

test('an official page body is returned', async () => {
  assert.equal(await fetchOfficial('https://pgportal.gov.in/x', { fetchImpl: answer('<table></table>') }), '<table></table>');
});

test('source state names map to the site names', () => {
  assert.equal(siteStateName('Chattisgarh'), 'Chhattisgarh');
  assert.equal(siteStateName('NCT of Delhi'), 'Delhi');
  assert.equal(siteStateName('Union Territory of Dadra & Nagar Haveli'), 'Dadra and Nagar Haveli');
  assert.equal(siteStateName('Union Territory of Andaman & Nicobar'), 'Andaman and Nicobar Islands');
  assert.equal(siteStateName('Union Territory of Jammu and Kashmir'), 'Jammu and Kashmir');
  assert.equal(siteStateName('KARNATAKA'), 'Karnataka');
  assert.equal(siteStateName('Atlantis'), null);
});

test('a job title printed where a name belongs is recognised', () => {
  assert.equal(isTitleLike('Additional Chief Secretary', 'Removal of Grievances'), true);
  assert.equal(isTitleLike('Under Secretary', 'Under Secretary'), true);
  assert.equal(isTitleLike('Suma.S', 'Under Secretary'), false);
});

test('a service tag or honorific on its own is not a name', () => {
  assert.equal(isTitleLike('IAS', 'Additional Chief Secretary'), true);
  assert.equal(isTitleLike('Shri.', 'Joint Secretary'), true);
  assert.equal(isTitleLike('Dr. Priyanka Soni IAS', 'Nodal Officer CPGRAMS'), false);
});

test('emails and phone numbers are recognised as contact details', () => {
  assert.equal(hasContactDetail('pg@gov.in'), true);
  assert.equal(hasContactDetail('011-2309 2345'), true);
  assert.equal(hasContactDetail('Under Secretary'), false);
});

test('losing more than a quarter of the rows is refused', () => {
  const keys = (n) => Array.from({ length: n }, (_, i) => `k${i}`);
  assert.deepEqual(guardRemovals(keys(10), keys(8)), { ok: true });
  const cut = guardRemovals(keys(10), keys(7));
  assert.equal(cut.ok, false);
  assert.match(cut.reason, /30%/);
  assert.equal(guardRemovals(keys(10), []).ok, false);
});

test('a file that differs only in its dates is not rewritten', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'collect-')), 'data.json');
  const original = '{"meta":{"collectedOn":"1 December 2026"},"rows":{"A":1}}';
  writeFileSync(path, original);
  assert.equal(writeJsonIfChanged(path, { meta: { collectedOn: '9 December 2026' }, rows: { A: 1 } }), false);
  assert.equal(readFileSync(path, 'utf8'), original);
  assert.equal(writeJsonIfChanged(path, { meta: { collectedOn: '9 December 2026' }, rows: { A: 2 } }), true);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).rows.A, 2);
});

test('dotted phone numbers and pincodes count as contact details', () => {
  assert.equal(hasContactDetail('0771.222.1234'), true);
  assert.equal(hasContactDetail('Mahanadi Bhawan, Raipur-492002'), true);
  assert.equal(hasContactDetail('Deputy Secretary (PG-2)'), false);
});

test('emails written out as [at] and [dot] count as contact details', () => {
  assert.equal(hasContactDetail('dmjal[at]nic[dot]in'), true);
  assert.equal(hasContactDetail('dm (at) nic (dot) in'), true);
});

test('Keralam is the site\'s Kerala', () => {
  assert.equal(siteStateName('Keralam'), 'Kerala');
});

test('the spam check can be skipped for structured data', async () => {
  const body = '{"officename":"Judi B.O"}';
  assert.equal(await fetchOfficial('https://api.data.gov.in/x', { fetchImpl: answer(body), spamCheck: false }), body);
});

test('a file can be written without indentation', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'collect-')), 'data.json');
  writeJsonIfChanged(path, { meta: {}, rows: { A: [1] } }, 'rows', { compact: true });
  assert.equal(readFileSync(path, 'utf8'), '{"meta":{},"rows":{"A":[1]}}\n');
});

test('a file with several parts is rewritten when any listed part changes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'parts-'));
  const path = join(dir, 'x.json');
  assert.equal(writeJsonIfChanged(path, { meta: { d: 1 }, rows: { a: 1 }, colonies: [['x', 'y']] }, ['rows', 'colonies']), true);
  assert.equal(writeJsonIfChanged(path, { meta: { d: 2 }, rows: { a: 1 }, colonies: [['x', 'y']] }, ['rows', 'colonies']), false);
  assert.equal(writeJsonIfChanged(path, { meta: { d: 2 }, rows: { a: 1 }, colonies: [['x', 'z']] }, ['rows', 'colonies']), true);
});
