import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalisePincode, lookupPincode, shownAfterRebuild, placeLine } from './pincode.js';

test('a found pincode is still shown after the page switches to its state', () => {
  const last = { text: '110001', result: { status: 'found', states: ['Delhi'], places: [] } };
  assert.equal(shownAfterRebuild(last, 'Delhi'), last);
});

test('a found pincode is not shown once another state is chosen', () => {
  const last = { text: '110001', result: { status: 'found', states: ['Delhi'], places: [] } };
  assert.equal(shownAfterRebuild(last, 'Karnataka'), null);
  assert.equal(shownAfterRebuild(null, 'Delhi'), null);
});

const files = {
  '/data/pincodes/index.json': { meta: { collectedOn: '1 January 2027' }, rows: { 110: ['delhi'], 403: ['goa', 'maharashtra'] } },
  '/data/pincodes/delhi.json': { meta: {}, rows: { 110001: [{ district: 'Central Delhi', office: 'Sample H.O', state: 'Delhi' }] } },
  '/data/pincodes/goa.json': { meta: {}, rows: { 403999: [{ district: 'North Goa', office: 'Border Town B.O', state: 'Goa' }] } },
  '/data/pincodes/maharashtra.json': { meta: {}, rows: { 403999: [{ district: 'Example', office: 'Border Village B.O', state: 'Maharashtra' }] } },
};
const load = async (path) => files[path] ?? null;

test('spaces inside a pincode are removed', () => {
  assert.equal(normalisePincode(' 110 001 '), '110001');
});

test('anything but six digits not starting with 0 is refused', () => {
  for (const bad of ['11001', '011001', 'abcdef', '1100011', '']) assert.equal(normalisePincode(bad), null, bad);
});

test('a known pincode gives its places', async () => {
  const result = await lookupPincode('110001', load);
  assert.equal(result.status, 'found');
  assert.deepEqual(result.places, [{ district: 'Central Delhi', office: 'Sample H.O', state: 'Delhi' }]);
  assert.deepEqual(result.states, ['Delhi']);
  assert.equal(result.collectedOn, '1 January 2027');
});

test('a pincode whose first three digits are not in the index is unknown', async () => {
  assert.equal((await lookupPincode('560001', load)).status, 'unknown');
});

test('a pincode missing from its state file is unknown', async () => {
  assert.equal((await lookupPincode('110099', load)).status, 'unknown');
});

test('data that cannot be loaded is unavailable', async () => {
  assert.equal((await lookupPincode('110001', async () => { throw new Error('offline'); })).status, 'unavailable');
  assert.equal((await lookupPincode('110001', async () => null)).status, 'unavailable');
});

test('a pincode in two states gives both states', async () => {
  const result = await lookupPincode('403999', load);
  assert.equal(result.status, 'found');
  assert.deepEqual(result.states, ['Goa', 'Maharashtra']);
  assert.equal(result.places.length, 2);
});

test('a place names its state when the pincode covers several', () => {
  const place = { district: 'North Goa', office: 'Border Town B.O', state: 'Goa' };
  assert.equal(placeLine(place, false), 'District: North Goa. Post office: Border Town B.O.');
  assert.equal(placeLine(place, true), 'Goa. District: North Goa. Post office: Border Town B.O.');
});
