import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDelhiList, parseOdishaList, parseRajasthanContacts, parseAssamHome, readStateLists, districtKey } from './state-lists.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('Delhi: each district head is read with the district from the post', () => {
  assert.deepEqual(parseDelhiList(fixture('delhi-dms.html')), [
    { district: 'North', name: 'Ms. Asha Specimen, IAS', post: 'District Magistrate (North)' },
    { district: 'South-West', name: 'Sh. Dev Sample, DANICS', post: 'District Magistrate (South-West)' },
    { district: 'Old Delhi', name: 'Sh. Kiran Placeholder, IAS', post: 'District Magistrate (Old Delhi)' },
  ]);
});

test('Delhi: a page without the expected heading is refused', () => {
  assert.throws(() => parseDelhiList('<table><tr><th>Name</th></tr></table>'), /layout/);
});

test('Odisha: only Collector rows are read, and the next page is found', () => {
  assert.deepEqual(parseOdishaList(fixture('odisha-officials.html')), {
    heads: [
      { district: 'ANUGOLA', name: 'Shri Ravi Example, IAS', post: 'Collector & District Magistrate' },
      { district: 'KATAKA', name: 'Smt. Meera Imaginary, IAS', post: 'Collector and District Magistrate, Cuttack' },
    ],
    hasNext: true,
  });
  assert.equal(parseOdishaList(fixture('odisha-officials-last.html')).hasNext, false);
});

test('Rajasthan: the Collector is read, and nothing but name and post is kept', () => {
  const head = parseRajasthanContacts(fixture('rajasthan-contacts.json'));
  assert.deepEqual(head, { name: 'Mr. Ravi Example (IAS)', post: 'DISTRICT COLLECTOR' });
  assert.deepEqual(Object.keys(head), ['name', 'post']);
});

test('Rajasthan: an empty officer name gives the post without a name', () => {
  const json = fixture('rajasthan-contacts.json').replace('Mr. Ravi Example (IAS) ', ' ');
  assert.deepEqual(parseRajasthanContacts(json), { name: null, post: 'DISTRICT COLLECTOR' });
});

test('Assam: the District Commissioner card is read, not the website manager', () => {
  assert.deepEqual(parseAssamHome(fixture('assam-home.html')), { name: 'Smt. Asha Sample, IAS', post: 'District Commissioner' });
  assert.deepEqual(parseAssamHome(fixture('assam-home-card.html')), { name: 'Shri Dev Placeholder, ACS', post: 'District Commissioner' });
  assert.equal(parseAssamHome(fixture('assam-home-manager-only.html')), null);
});

test('Assam: a page that is not an Assam government page is refused', () => {
  assert.throws(() => parseAssamHome('<title>Casino</title>'), /Assam/);
});

test('district names match across sources despite spacing and dashes', () => {
  assert.equal(districtKey('South-West'), districtKey('South West'));
  assert.equal(districtKey('ANUGOLA'), districtKey('Anugola'));
});

test('a reader for each state fills in names, with the official source', async () => {
  const pages = {
    'https://revenue.delhi.gov.in/revenue/list-dc-districts': fixture('delhi-dms.html'),
    'https://odisha.gov.in/en/state-portal-district-officials?page=0': fixture('odisha-officials.html'),
    'https://odisha.gov.in/en/state-portal-district-officials?page=1': fixture('odisha-officials-last.html'),
  };
  const fetchImpl = async (url, init) => {
    if (url.includes('districtfrontwebapi')) {
      assert.equal(JSON.parse(init.body).AdvanceSearchModel.DepartmentCode, 22);
      return new Response(fixture('rajasthan-contacts.json'));
    }
    return pages[url] == null ? new Response('missing', { status: 404 }) : new Response(pages[url]);
  };
  pages['https://samplepur.assam.gov.in/'] = fixture('assam-home.html');
  const { found, failed } = await readStateLists({
    fetchImpl, pauseMs: 0, rajasthanCodes: { Ajmer: { site: 'ajmer', code: 22 } }, assamSites: { Samplepur: 'samplepur.assam.gov.in', Downpur: 'downpur.assam.gov.in' },
  });
  assert.deepEqual(failed, []);
  assert.deepEqual(found.Delhi[districtKey('South West')], {
    name: 'Sh. Dev Sample, DANICS', post: 'District Magistrate (South-West)', source: 'https://revenue.delhi.gov.in/revenue/list-dc-districts',
  });
  assert.equal(found.Odisha[districtKey('Puri')].name, 'Shri Chand Specimen, IAS');
  assert.equal(found.Odisha[districtKey('Puri')].source, 'https://odisha.gov.in/en/state-portal-district-officials');
  assert.deepEqual(found.Assam[districtKey('Samplepur')], { name: 'Smt. Asha Sample, IAS', post: 'District Commissioner', source: 'https://samplepur.assam.gov.in/' });
  assert.equal(found.Assam[districtKey('Downpur')], undefined, 'an unreadable district site is simply missing');
  assert.deepEqual(found.Rajasthan[districtKey('Ajmer')], { name: 'Mr. Ravi Example (IAS)', post: 'DISTRICT COLLECTOR', source: 'https://ajmer.rajasthan.gov.in/' });
});

test('a state whose source cannot be read is reported, the others still read', async () => {
  const fetchImpl = async (url) => (url.includes('delhi') ? new Response(fixture('delhi-dms.html')) : new Response('down', { status: 503 }));
  const { found, failed } = await readStateLists({ fetchImpl, pauseMs: 0, rajasthanCodes: {}, assamSites: {} });
  assert.ok(found.Delhi);
  assert.deepEqual(failed.map((f) => f.state), ['Odisha']);
});

test('a district-by-district source that mostly fails is reported, so its old names are kept', async () => {
  const fetchImpl = async (url) => (url.includes('delhi') ? new Response(fixture('delhi-dms.html')) : new Response('down', { status: 503 }));
  const { found, failed } = await readStateLists({
    fetchImpl, pauseMs: 0,
    rajasthanCodes: { Ajmer: { site: 'ajmer', code: 22 }, Alwar: { site: 'alwar', code: 23 } },
    assamSites: { Samplepur: 'samplepur.assam.gov.in', Downpur: 'downpur.assam.gov.in' },
  });
  assert.equal(found.Rajasthan, undefined);
  assert.equal(found.Assam, undefined);
  assert.deepEqual(failed.map((f) => f.state).sort(), ['Assam', 'Odisha', 'Rajasthan']);
  assert.match(failed.find((f) => f.state === 'Assam').error, /0 of 2/);
});
