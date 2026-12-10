import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findColonies, zoneHead } from './delhiZones.js';

const data = {
  meta: { collectedOn: '10 December 2026' },
  rows: { 'Karol Bagh': { zone: 'Karol Bagh', post: 'Deputy Commissioner, Karol Bagh Zone', name: 'Ms. Sample' } },
  colonies: [
    ['BAPA NAGAR, DEV NAGAR', 'Karol Bagh'],
    ['DEV NAGAR EXTN.', 'Karol Bagh'],
    ['LAJPAT NAGAR-II', 'Central'],
    ['LAJPAT NAGAR-IV', 'Central'],
    ['A-1B LIG FLAT P.VIHAR', 'Keshav Puram'],
  ],
};

test('a colony is found by any of its words, in any case', () => {
  assert.deepEqual(findColonies(data, 'dev nagar').map((c) => c.colony), ['DEV NAGAR EXTN.', 'BAPA NAGAR, DEV NAGAR']);
  assert.deepEqual(findColonies(data, 'lajpat 2').map((c) => c.colony), []);
  assert.deepEqual(findColonies(data, 'Lajpat Nagar').map((c) => c.zone), ['Central', 'Central']);
});

test('punctuation in the search or the name does not matter', () => {
  assert.deepEqual(findColonies(data, 'p vihar').map((c) => c.colony), ['A-1B LIG FLAT P.VIHAR']);
});

test('very short searches and missing data give nothing', () => {
  assert.deepEqual(findColonies(data, 'a'), []);
  assert.deepEqual(findColonies(null, 'dev nagar'), []);
});

test('results are capped', () => {
  const many = { colonies: Array.from({ length: 30 }, (_, i) => [`NAGAR ${i}`, 'West']) };
  assert.equal(findColonies(many, 'nagar').length, 8);
});

test('a zone without a saved head still has its post', () => {
  assert.equal(zoneHead(data, 'Karol Bagh').name, 'Ms. Sample');
  assert.deepEqual(zoneHead(data, 'West'), { zone: 'West', post: 'Deputy Commissioner, West Zone', name: null });
});
