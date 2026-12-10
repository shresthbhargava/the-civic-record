import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseColonies, parseZoneMenu, parseZoneHead, zoneName, collectMcd, ZONE_POST } from './mcd.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const today = new Date('2026-12-10T06:00:00Z');

test('each colony is read with its MCD zone', () => {
  assert.deepEqual(parseColonies(fixture('mcd-portal.html')), [
    ['A-1 SAMPLE FLATS P.VIHAR', 'Keshav Puram'],
    ['14, FAKE ROAD, CIVIL LINES,DELHI 54 (REG. NO. 2-LOP)', 'City SP'],
    ['TESTPUR EXTN.', 'Karol Bagh'],
    ['SAMPLE VIHAR', 'Shahdara South'],
  ]);
});

test('the zone names used by different MCD pages are the same zone', () => {
  for (const [a, b] of [['City-SP Zone', 'CITY S.P. ZONE'], ['South Shahdara Zone', 'SHAHDARA SOUTH ZONE'], ['Civil Lines', 'CIVIL LINE ZONE'], ['Keshav Puram', 'KESHAVPURAM ZONE'], ['Najafgarh zone', 'NAJAFGARH ZONE']]) {
    assert.equal(zoneName(a), zoneName(b), `${a} / ${b}`);
  }
  assert.equal(zoneName('Moon Zone'), null);
});

test('the zone menu gives each zone page', () => {
  assert.deepEqual(parseZoneMenu(fixture('mcd-zones.html')).map((z) => z.zone), ['Karol Bagh', 'City SP', 'Shahdara South', 'Keshav Puram']);
});

test('the Deputy Commissioner is read from the zone contacts, with no contact details', () => {
  const head = parseZoneHead(JSON.parse(fixture('mcd-key-contacts.json')).menuName);
  assert.deepEqual(head, { name: 'Ms. Asha Specimen, IAS' });
});

test('the zone head is read from the other layouts MCD zones use', () => {
  const strong = "<div class='text-center'> <h3>Col. Dev Sample</h3> <strong>Deputy Commissioner</strong><br><br> <strong>011-00000001</strong>";
  const headings = "<div class='contact-header'> <h1>Sample Zone New Delhi</h1> <p>Contact No. : 011-00000002</p> <br> <h1>Sh Kiran Placeholder, IAS</h1> <h3>Deputy Commissioner</h3> <p>Mobile No : 9000000006</p>";
  assert.deepEqual(parseZoneHead(strong), { name: 'Col. Dev Sample' });
  assert.deepEqual(parseZoneHead(headings), { name: 'Sh Kiran Placeholder, IAS' });
});

test('an additional deputy commissioner is not taken for the zone head', () => {
  assert.equal(parseZoneHead(JSON.parse(fixture('mcd-key-contacts-other.json')).menuName), null);
});

function web(overrides = {}) {
  const menu = (guid, kc) => JSON.stringify({ [guid]: [{ menuName: 'Duty roster', menuGuide: 'x' }, { menuName: ' Key Contacts ', menuGuide: kc }] });
  const pages = {
    'https://mcdonline.nic.in/portal': fixture('mcd-portal.html'),
    'https://mcdonline.nic.in/portal/zones': fixture('mcd-zones.html'),
    'https://mcdonline.nic.in/portal/showSubMenu?menuguide=808a4f82-0000-0000-0000-000000000001': menu('808a4f82-0000-0000-0000-000000000001', 'kc1'),
    'https://mcdonline.nic.in/portal/showSubMenu?menuguide=808a4f82-0000-0000-0000-000000000002': menu('808a4f82-0000-0000-0000-000000000002', 'kc2'),
    'https://mcdonline.nic.in/portal/showSubMenu?menuguide=808a4f82-0000-0000-0000-000000000003': menu('808a4f82-0000-0000-0000-000000000003', 'kc3'),
    'https://mcdonline.nic.in/portal/showSubMenu?menuguide=808a4f82-0000-0000-0000-000000000004': JSON.stringify({ x: [] }),
    'https://mcdonline.nic.in/portal/showContent?menuguide=kc1': fixture('mcd-key-contacts.json'),
    'https://mcdonline.nic.in/portal/showContent?menuguide=kc2': '{"menuName":"<p>A table we cannot read</p>"}',
    'https://mcdonline.nic.in/portal/showContent?menuguide=kc3': fixture('mcd-key-contacts-other.json'),
    ...overrides,
  };
  return async (url) => (pages[url] == null ? new Response('missing', { status: 404 }) : new Response(pages[url]));
}

const tempPath = (saved) => {
  const path = join(mkdtempSync(join(tmpdir(), 'mcd-')), 'delhi-mcd.json');
  if (saved) writeFileSync(path, JSON.stringify(saved));
  return path;
};

test('every zone gets its post, and a name where its page prints one', async () => {
  const path = tempPath();
  const result = await collectMcd({ fetchImpl: web(), today, path });
  assert.equal(result.changed, true);
  const data = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(data.meta.collectedOn, '10 December 2026');
  assert.deepEqual(data.rows['Karol Bagh'], { zone: 'Karol Bagh', post: `${ZONE_POST}, Karol Bagh Zone`, name: 'Ms. Asha Specimen, IAS' });
  assert.deepEqual(data.rows['City SP'], { zone: 'City SP', post: `${ZONE_POST}, City SP Zone`, name: null });
  assert.equal(data.colonies.length, 4);
  assert.ok(!JSON.stringify(data).match(/example\[dot\]|9000000/), 'no contact details');
});

test('a zone page that cannot be read keeps its last name', async () => {
  const kept = { zone: 'Karol Bagh', post: `${ZONE_POST}, Karol Bagh Zone`, name: 'Old Name' };
  const path = tempPath({ meta: {}, rows: { 'Karol Bagh': kept }, colonies: [] });
  const result = await collectMcd({ fetchImpl: web({ 'https://mcdonline.nic.in/portal/showContent?menuguide=kc1': null }), today, path });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows['Karol Bagh'], kept);
  assert.ok(result.flagged.some((f) => f.includes('Karol Bagh')));
});

test('a colony list that shrinks by more than a quarter is refused', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`COLONY ${i}`, 'Karol Bagh']);
  const path = tempPath({ meta: {}, rows: {}, colonies: many });
  const before = readFileSync(path, 'utf8');
  const result = await collectMcd({ fetchImpl: web(), today, path });
  assert.match(result.failed, /colonies/);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('an unreachable MCD site leaves the saved file untouched', async () => {
  const path = tempPath({ meta: {}, rows: { A: {} }, colonies: [] });
  const before = readFileSync(path, 'utf8');
  const result = await collectMcd({ fetchImpl: web({ 'https://mcdonline.nic.in/portal': null }), today, path });
  assert.match(result.failed, /404/);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('a contacts page whose head cannot be read keeps the last name, and says so', async () => {
  const kept = { zone: 'City SP', post: `${ZONE_POST}, City SP Zone`, name: 'Old City Name' };
  const path = tempPath({ meta: {}, rows: { 'City SP': kept }, colonies: [] });
  const result = await collectMcd({ fetchImpl: web(), today, path });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows['City SP'], kept);
  assert.ok(result.flagged.some((f) => f.includes('City SP') && f.includes('last name kept')));
});

test('a zone that drops out of the zone menu keeps its saved row', async () => {
  const kept = { zone: 'Narela', post: `${ZONE_POST}, Narela Zone`, name: 'Old Narela Name' };
  const path = tempPath({ meta: {}, rows: { Narela: kept }, colonies: [] });
  const result = await collectMcd({ fetchImpl: web(), today, path });
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).rows.Narela, kept);
  assert.ok(result.flagged.some((f) => f.includes('Narela')));
});

test('a zone menu that gives no zones is a failure, not an empty list', async () => {
  const path = tempPath({ meta: {}, rows: { 'Karol Bagh': { zone: 'Karol Bagh', post: 'x', name: 'Kept' } }, colonies: [] });
  const before = readFileSync(path, 'utf8');
  const result = await collectMcd({ fetchImpl: web({ 'https://mcdonline.nic.in/portal/zones': '<html><body>Zones moved</body></html>' }), today, path });
  assert.match(result.failed, /zone/i);
  assert.equal(readFileSync(path, 'utf8'), before);
});
