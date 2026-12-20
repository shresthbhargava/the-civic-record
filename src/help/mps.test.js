import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seatsIn } from './mps.js';
import { STATE_OFFICERS } from './states.js';

const UT = 'Dadra and Nagar Haveli and Daman and Diu';
const data = { rows: [
  { name: 'B Example', party: 'P', state: 'Delhi', constituency: 'West Delhi' },
  { name: 'A Example', party: 'P', state: 'Delhi', constituency: 'East Delhi' },
  { name: 'C Example', party: 'P', state: UT, constituency: 'Dadra and Nagar Haveli' },
  { name: 'D Example', party: 'P', state: UT, constituency: 'Daman and Diu' },
] };

test('a state lists its own constituencies in order, with a name only', () => {
  assert.deepEqual(seatsIn(data, 'Delhi'), [
    { constituency: 'East Delhi', name: 'A Example' }, { constituency: 'West Delhi', name: 'B Example' },
  ]);
});

test('the merged union territory is matched to the part the visitor chose', () => {
  assert.deepEqual(seatsIn(data, 'Daman and Diu').map((s) => s.name), ['D Example']);
  assert.deepEqual(seatsIn(data, 'Dadra and Nagar Haveli').map((s) => s.name), ['C Example']);
});

test('no file or no match gives an empty list', () => {
  assert.deepEqual(seatsIn(null, 'Delhi'), []);
  assert.deepEqual(seatsIn(data, 'Goa'), []);
});

test('every state and union territory on the site has at least one seat in the real file', () => {
  const real = JSON.parse(readFileSync(new URL('../../public/data/mps.json', import.meta.url), 'utf8'));
  for (const state of Object.keys(STATE_OFFICERS)) assert.ok(seatsIn(real, state).length > 0, state);
});
