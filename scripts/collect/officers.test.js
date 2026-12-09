import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseOfficersPage, collectOfficers } from './officers.js';
import { SITE_STATES } from './lib.js';

const fixture = readFileSync(new URL('./fixtures/officers.html', import.meta.url), 'utf8');
const answer = (body) => async () => new Response(body);
const today = new Date('2026-12-09T06:00:00Z');

// A saved file holding every site state, as the site has today
function savedFile() {
  const path = join(mkdtempSync(join(tmpdir(), 'officers-')), 'state-officers.json');
  const rows = Object.fromEntries(SITE_STATES.map((s) => [s, { name: `Old ${s}`, post: 'Old Post' }]));
  writeFileSync(path, JSON.stringify({ meta: { pageUpdated: '30 November 2026' }, rows }));
  return path;
}

// The fixture's three rows, then one made-up row for every other state
function fullPage({ skip = 0, sameAsSaved = false } = {}) {
  const rows = SITE_STATES.slice(skip).map((s, i) =>
    `<tr><td>${i}</td><td>${s}</td><td>${sameAsSaved ? `Old ${s}` : `New ${s}`}<br>${sameAsSaved ? 'Old Post' : 'New Post'}</td><td>x</td><td>y</td></tr>`);
  return fixture.replace(/<tbody>[\s\S]*<\/tbody>/, `<tbody>${rows.join('')}</tbody>`);
}

test('the page gives each state its officer name and post', () => {
  const { pageUpdated, rows } = parseOfficersPage(fixture);
  assert.equal(pageUpdated, '7 December 2026');
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.find((r) => r.state === 'Chhattisgarh'), { state: 'Chhattisgarh', name: 'Ravi Kumar', post: 'Under Secretary' });
});

test('a title printed where a name belongs is withheld and flagged', () => {
  const { rows, flagged } = parseOfficersPage(fixture);
  assert.equal(rows.find((r) => r.state === 'Ladakh').name, null);
  assert.ok(flagged.some((f) => f.includes('Ladakh')));
});

test('HTML entities and stray spaces are cleaned', () => {
  const delhi = parseOfficersPage(fixture).rows.find((r) => r.state === 'Delhi');
  assert.deepEqual(delhi, { state: 'Delhi', name: 'A & B Rao', post: 'Section Officer' });
});

test('the address and phone columns are never copied', () => {
  const text = JSON.stringify(parseOfficersPage(fixture));
  for (const secret of ['Fake Bhawan', 'Imaginary House', '0771', 'example.invalid']) assert.ok(!text.includes(secret), secret);
});

test('a changed page layout stops the collector', () => {
  const swapped = fixture.replace('<th>Address</th>', '<th>TEMP</th>')
    .replace('<th>Phone No/Fax/Email</th>', '<th>Address</th>').replace('<th>TEMP</th>', '<th>Phone No/Fax/Email</th>');
  assert.throws(() => parseOfficersPage(swapped), /layout/);
});

test('a contact detail typed into the post is dropped and flagged', () => {
  const page = fixture.replace('Ravi Kumar<br>Under Secretary', 'Ravi Kumar<br>Under Secretary, pg@example.invalid');
  const { rows, flagged } = parseOfficersPage(page);
  assert.ok(!rows.some((r) => r.state === 'Chhattisgarh'));
  assert.ok(flagged.some((f) => f.includes('Chhattisgarh')));
});

test('a state the site does not know is flagged, not guessed', () => {
  const page = fixture.replace('<td>Chattisgarh</td>', '<td>Atlantis</td>');
  const { rows, flagged } = parseOfficersPage(page);
  assert.equal(rows.length, 2);
  assert.ok(flagged.some((f) => f.includes('Atlantis')));
});

test('an unreachable source leaves the saved file untouched', async () => {
  const path = savedFile();
  const before = readFileSync(path, 'utf8');
  const fetchImpl = async () => { throw new Error('timed out'); };
  const result = await collectOfficers({ fetchImpl, today, path });
  assert.match(result.failed, /timed out/);
  assert.equal(result.changed, false);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('a page that would drop many states leaves the saved file untouched', async () => {
  const path = savedFile();
  const before = readFileSync(path, 'utf8');
  const result = await collectOfficers({ fetchImpl: answer(fullPage({ skip: 17 })), today, path });
  assert.match(result.failed, /remove/);
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('a new page date alone is not a change', async () => {
  const path = savedFile();
  const result = await collectOfficers({ fetchImpl: answer(fullPage({ sameAsSaved: true })), today, path });
  assert.equal(result.changed, false);
});

test('a real change is saved with its dates and allowed fields only', async () => {
  const path = savedFile();
  const result = await collectOfficers({ fetchImpl: answer(fullPage()), today, path });
  assert.equal(result.changed, true);
  const saved = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(saved.meta.pageUpdated, '7 December 2026');
  assert.equal(saved.meta.collectedOn, '9 December 2026');
  assert.deepEqual(saved.rows.Karnataka, { name: 'New Karnataka', post: 'New Post' });
  assert.equal(result.before.rows.Karnataka.name, 'Old Karnataka');
});

test('an address printed under the post is dropped and flagged', () => {
  const page = fixture.replace('Ravi Kumar<br>Under Secretary', 'Ravi Kumar<br>Under Secretary<br>Room 12, Mahanadi Bhawan');
  const { rows, flagged } = parseOfficersPage(page);
  assert.ok(!rows.some((r) => r.state === 'Chhattisgarh'));
  assert.ok(flagged.some((f) => f.includes('Chhattisgarh')));
});

test('a page without its date is flagged, not shown blank', () => {
  const { pageUpdated, flagged } = parseOfficersPage(fixture.replace(/Updated On: [\d-]+/, ''));
  assert.equal(pageUpdated, null);
  assert.ok(flagged.some((f) => f.includes('date')));
});
