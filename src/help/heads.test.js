import test from 'node:test';
import assert from 'node:assert/strict';
import { HEADS, headFor } from './heads.js';

const all = Object.entries(HEADS).flatMap(([state, items]) => Object.entries(items).map(([id, head]) => [state, id, head]));

test('every head names a post, a source and the date it was read', () => {
  for (const [state, id, head] of all) {
    assert.ok(head.post, `${state} ${id} post`);
    assert.match(head.source.url, /^https:\/\//, `${state} ${id} source`);
    assert.match(head.readOn, /\d{4}$/, `${state} ${id} date`);
  }
});

test('a missing name always says why', () => {
  for (const [state, id, head] of all) if (head.name === null) assert.ok(head.note, `${state} ${id} note`);
});

test('lookup prefers the option and falls back to the problem', () => {
  assert.equal(headFor('Delhi', 'road-main', 'roads').department, 'Public Works Department, Delhi');
  assert.equal(headFor('Maharashtra', 'general-roads', 'roads').post, 'Additional Chief Secretary, Public Works Department');
  assert.equal(headFor('Kerala', 'x', 'roads'), null);
});
