import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseDistrictList, parseWhosWho, siteStateForDistrict, collectDistricts, GENERIC_POST, candidateSites } from './districts.js';

test('candidate websites follow the official naming patterns', () => {
  assert.deepEqual(candidateSites('Rajasthan', 'Sawai Madhopur').slice(0, 3), [
    'https://sawaimadhopur.nic.in/whos-who/', 'https://sawaimadhopur.nic.in/en/whos-who/', 'https://sawaimadhopur.rajasthan.gov.in/whos-who/',
  ]);
  assert.ok(candidateSites('Gujarat', 'Anand').every((u) => /^https:\/\/[a-z]+\.(nic|[a-z]+\.gov|gov)\.in\//.test(u)));
});

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const today = new Date('2026-12-09T06:00:00Z');

test('the directory page gives district names and the total', () => {
  assert.deepEqual(parseDistrictList(fixture('igod-up.html')), { total: 3, names: ['Sampleganj', 'Testpur'] });
});

test('the Collector is read from a page laid out in rows', () => {
  assert.deepEqual(parseWhosWho(fixture('whos-who-rows.html')), { name: 'Smt. Asha Sample, I.A.S.', post: 'Collector & District Magistrate' });
});

test('the Collector is read from a page laid out in groups', () => {
  assert.deepEqual(parseWhosWho(fixture('whos-who-groups.html')), { name: 'Dr. Dev Placeholder', post: 'DM Testpur' });
});

test('an additional district magistrate is never taken for the Collector', () => {
  const onlyAdm = fixture('whos-who-rows.html').replace(/<tr><td><img src="y.jpg"[\s\S]*?<\/tr>/, '');
  assert.equal(parseWhosWho(onlyAdm), null);
});

test('emails, addresses and phone numbers never reach the result', () => {
  const text = JSON.stringify([parseWhosWho(fixture('whos-who-rows.html')), parseWhosWho(fixture('whos-who-groups.html'))]);
  for (const secret of ['example[dot]invalid', 'Fake Road', '05162', '9000000002', 'Collectorate']) assert.ok(!text.includes(secret), secret);
});

test('an office address like "Collectorate" is never taken for the Collector', () => {
  const page = '<title>Who\'s Who</title><table><tr><td>dm[at]x[dot]in</td><td>Collectorate Sampleganj</td></tr></table>';
  assert.equal(parseWhosWho(page), null);
});

test('without column headings, the name must sit right before the designation', () => {
  const page = '<title>Who\'s Who</title><table><tr><td>Shri Kiran Imaginary</td><td>Deputy Commissioner</td><td>dc[at]x[dot]in</td></tr></table>';
  assert.deepEqual(parseWhosWho(page), { name: 'Shri Kiran Imaginary', post: 'Deputy Commissioner' });
});

test('a post repeated inside the name cell is cut off', () => {
  const page = fixture('whos-who-groups.html').replace('Dr. Dev Placeholder', 'Sri. Dev Placeholder, I.A.S.,District Collector &amp; Magistrate, Testpur');
  assert.deepEqual(parseWhosWho(page), { name: 'Sri. Dev Placeholder, I.A.S.', post: 'DM Testpur' });
});

test('a misspelt post in the name cell gives no name', () => {
  const page = fixture('whos-who-groups.html').replace('Dr. Dev Placeholder', 'District Majistrate');
  assert.deepEqual(parseWhosWho(page), { name: null, post: 'DM Testpur' });
});

test('a contact detail in the name cell drops the row', () => {
  const page = fixture('whos-who-groups.html').replace('Dr. Dev Placeholder', 'Dr. Dev 9000000009');
  assert.equal(parseWhosWho(page), null);
});

test('a page that is not a Who\'s Who page is refused', () => {
  assert.throws(() => parseWhosWho('<html><head><title>Casino</title></head></html>'), /Who's Who/);
});

test('a designation printed in the name cell gives no name', () => {
  const page = fixture('whos-who-groups.html').replace('Dr. Dev Placeholder', 'District Magistrate');
  assert.deepEqual(parseWhosWho(page), { name: null, post: 'DM Testpur' });
});

test('districts of the merged territory go to the site\'s two territories', () => {
  const merged = 'Dadra and Nagar Haveli and Daman and Diu';
  assert.equal(siteStateForDistrict(merged, 'Dadra And Nagar Haveli'), 'Dadra and Nagar Haveli');
  assert.equal(siteStateForDistrict(merged, 'Diu'), 'Daman and Diu');
  assert.equal(siteStateForDistrict('Andaman And Nicobar Islands', 'South Andaman'), 'Andaman and Nicobar Islands');
});

const noLists = async () => ({ found: {}, failed: [] });

// A pretend internet: the directory, and the district sites in the reviewed list
function web(overrides = {}) {
  const pages = {
    'https://igod.gov.in/sg/district/states': fixture('igod-states.html'),
    'https://igod.gov.in/sg/UP/E042/organizations': fixture('igod-up.html'),
    'https://igod.gov.in/sg/UP/E042/organizations_more/2/5': fixture('igod-up-more.html'),
    'https://igod.gov.in/sg/ND/E042/organizations': fixture('igod-nd.html'),
    'https://sampleganj.nic.in/whos-who/': fixture('whos-who-rows.html'),
    'https://testpur.nic.in/whos-who/': fixture('whos-who-groups.html'),
    ...overrides,
  };
  return async (url) => (pages[url] == null ? new Response('missing', { status: 404 }) : new Response(pages[url]));
}

function setup(saved) {
  const dir = mkdtempSync(join(tmpdir(), 'districts-'));
  const sitesPath = join(dir, 'district-sites.json');
  writeFileSync(sitesPath, JSON.stringify({
    'Sampleganj, Uttar Pradesh': 'https://sampleganj.nic.in/whos-who/',
    'Testpur, Uttar Pradesh': 'https://testpur.nic.in/whos-who/',
  }));
  const path = join(dir, 'districts.json');
  if (saved) writeFileSync(path, JSON.stringify(saved));
  return { path, sitesPath };
}

test('every district is listed, with a name where its site gives one', async () => {
  const { path, sitesPath } = setup();
  const result = await collectDistricts({ fetchImpl: web(), today, path, sitesPath, concurrency: 2, stateLists: noLists });
  assert.equal(result.changed, true);
  const { rows, meta } = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(meta.collectedOn, '9 December 2026');
  assert.deepEqual(Object.keys(rows), ['Dadra And Nagar Haveli, Dadra and Nagar Haveli', 'Diu, Daman and Diu', 'Fakenagar, Uttar Pradesh', 'Sampleganj, Uttar Pradesh', 'Testpur, Uttar Pradesh']);
  assert.deepEqual(rows['Sampleganj, Uttar Pradesh'], { state: 'Uttar Pradesh', district: 'Sampleganj', post: 'Collector & District Magistrate', name: 'Smt. Asha Sample, I.A.S.', source: 'https://sampleganj.nic.in/whos-who/' });
  assert.deepEqual(rows['Fakenagar, Uttar Pradesh'], { state: 'Uttar Pradesh', district: 'Fakenagar', post: GENERIC_POST, name: null, source: null });
});

test('names from a state-wide official list fill that state\'s districts', async () => {
  const { path, sitesPath } = setup();
  const stateLists = async () => ({
    found: { 'Uttar Pradesh': { fakenagar: { name: 'Shri Listed Person', post: 'District Magistrate', source: 'https://up.gov.in/list' } } },
    failed: [],
  });
  await collectDistricts({ fetchImpl: web(), today, path, sitesPath, stateLists });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows['Fakenagar, Uttar Pradesh'], {
    state: 'Uttar Pradesh', district: 'Fakenagar', post: 'District Magistrate', name: 'Shri Listed Person', source: 'https://up.gov.in/list',
  });
});

test('when a state-wide list cannot be read, that state keeps its last good names', async () => {
  const kept = { state: 'Uttar Pradesh', district: 'Fakenagar', post: 'DM', name: 'Old Listed', source: 'https://up.gov.in/list' };
  const { path, sitesPath } = setup({ meta: {}, rows: { 'Fakenagar, Uttar Pradesh': kept } });
  const stateLists = async () => ({ found: {}, failed: [{ state: 'Uttar Pradesh', error: 'answered 503' }] });
  const result = await collectDistricts({ fetchImpl: web(), today, path, sitesPath, stateLists });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows['Fakenagar, Uttar Pradesh'], kept);
  assert.ok(result.flagged.some((f) => /Uttar Pradesh.*503/.test(f)));
});

test('a district missing from its state-wide list keeps its last good name', async () => {
  const kept = { state: 'Uttar Pradesh', district: 'Fakenagar', post: 'DM', name: 'Old Listed', source: 'https://up.gov.in/list' };
  const { path, sitesPath } = setup({ meta: {}, rows: { 'Fakenagar, Uttar Pradesh': kept } });
  const stateLists = async () => ({ found: { 'Uttar Pradesh': { sampleganj: { name: 'X Y', post: 'DM', source: 's' } } }, failed: [] });
  await collectDistricts({ fetchImpl: web(), today, path, sitesPath, stateLists });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows['Fakenagar, Uttar Pradesh'], kept);
});

test('a district site that cannot be read keeps its last good entry and is flagged', async () => {
  const kept = { state: 'Uttar Pradesh', district: 'Testpur', post: 'DM Testpur', name: 'Old Name', source: 'https://testpur.nic.in/whos-who/' };
  const { path, sitesPath } = setup({ meta: {}, rows: { 'Testpur, Uttar Pradesh': kept } });
  const result = await collectDistricts({ fetchImpl: web({ 'https://testpur.nic.in/whos-who/': null }), today, path, sitesPath, concurrency: 2, stateLists: noLists });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows['Testpur, Uttar Pradesh'], kept);
  assert.ok(result.flagged.some((f) => f.includes('Testpur')));
});

test('an unreachable directory leaves the saved file untouched', async () => {
  const { path, sitesPath } = setup({ meta: {}, rows: { A: {} } });
  const before = readFileSync(path, 'utf8');
  const result = await collectDistricts({ fetchImpl: web({ 'https://igod.gov.in/sg/district/states': null }), today, path, sitesPath, stateLists: noLists });
  assert.match(result.failed, /404/);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('losing most names at once is refused', async () => {
  const named = (d) => ({ state: 'Uttar Pradesh', district: d, post: 'DM', name: `Name ${d}`, source: 'x' });
  const saved = { meta: {}, rows: Object.fromEntries(['Sampleganj', 'Testpur', 'Fakenagar'].map((d) => [`${d}, Uttar Pradesh`, named(d)])) };
  const { path, sitesPath } = setup(saved);
  writeFileSync(sitesPath, '{}');
  const before = readFileSync(path, 'utf8');
  const result = await collectDistricts({ fetchImpl: web(), today, path, sitesPath, stateLists: noLists });
  assert.match(result.failed, /names/);
  assert.equal(readFileSync(path, 'utf8'), before);
});
