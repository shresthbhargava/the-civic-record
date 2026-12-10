import { test } from 'node:test';
import assert from 'node:assert/strict';
import { districtsIn } from './districts.js';

const data = { meta: {}, rows: {
  'Testpur, Uttar Pradesh': { state: 'Uttar Pradesh', district: 'Testpur', post: 'DM Testpur', name: 'Dr. Dev Placeholder', source: 'https://testpur.nic.in/whos-who/' },
  'Agrapur, Uttar Pradesh': { state: 'Uttar Pradesh', district: 'Agrapur', post: 'District Collector / District Magistrate', name: null, source: null },
  'Anand, Gujarat': { state: 'Gujarat', district: 'Anand', post: 'Collector', name: 'Shri Example', source: 'x' },
} };

test('a state lists its own districts in alphabetical order', () => {
  assert.deepEqual(districtsIn(data, 'Uttar Pradesh').map((d) => d.district), ['Agrapur', 'Testpur']);
});

test('a state with no districts in the file gives an empty list', () => {
  assert.deepEqual(districtsIn(data, 'Goa'), []);
  assert.deepEqual(districtsIn(null, 'Goa'), []);
});

test('a failed download is tried again next time instead of being remembered', async () => {
  const { loadDistricts } = await import('./districts.js');
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) throw new Error('network blip');
    return { ok: true, json: async () => ({ rows: { a: { district: 'A' } } }) };
  };
  try {
    assert.equal(await loadDistricts(), null);
    assert.deepEqual(await loadDistricts(), { rows: { a: { district: 'A' } } });
  } finally {
    globalThis.fetch = real;
  }
});
