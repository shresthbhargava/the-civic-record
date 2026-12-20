import test from 'node:test';
import assert from 'node:assert/strict';
import India from '@svg-maps/india';
import { STATE_OFFICERS, officerFor } from './states.js';
import { STATE_CHANNELS } from './channels.js';
import { channelsFor } from './logic.js';

test('every region on the map has a grievance officer entry', () => {
  for (const { name } of India.locations) assert.ok(officerFor(name), name);
});

test('covers all states and union territories, including Ladakh', () => {
  assert.equal(Object.keys(STATE_OFFICERS).length, 37);
  assert.ok(officerFor('Ladakh'));
});

test('an officer is a post, and a name where printed: no personal contact details', () => {
  for (const [state, officer] of Object.entries(STATE_OFFICERS)) {
    assert.deepEqual(Object.keys(officer).sort(), ['name', 'post'], state);
    assert.ok(officer.post, state);
    assert.doesNotMatch(JSON.stringify(officer), /@|\d{8,}/, state);
  }
});

test('a title printed where a name belongs is not shown as a name', () => {
  assert.equal(officerFor('Punjab').name, null);
  assert.equal(officerFor('Odisha').name, null);
});

test('every researched channel belongs to a known state and has a source and a way in', () => {
  for (const [state, channels] of Object.entries(STATE_CHANNELS)) {
    assert.ok(officerFor(state), state);
    for (const c of channels) {
      assert.ok(['general', 'municipal', 'water', 'electricity'].includes(c.for), state);
      assert.match(c.sourceUrl, /^https?:\/\//, state);
      assert.ok(c.phone || c.url, `${state} ${c.label}`);
      assert.ok(c.label, state);
    }
  }
});

test('a problem gets its own channel first, and the state helpline is always offered too', () => {
  const data = { X: [
    { for: 'general', label: 'g' }, { for: 'water', label: 'w' }, { for: 'electricity', label: 'e' },
  ] };
  assert.deepEqual(channelsFor(data, 'X', 'water').map((c) => c.label), ['w', 'g']);
  assert.deepEqual(channelsFor(data, 'X', 'garbage').map((c) => c.label), ['g']);
  assert.deepEqual(channelsFor(data, 'Y', 'water'), []);
});

test('an electricity supply fault line is not offered for a streetlight', () => {
  const data = { X: [{ for: 'general', label: 'g' }, { for: 'electricity', label: 'e' }] };
  assert.deepEqual(channelsFor(data, 'X', 'streetlights').map((c) => c.label), ['g']);
});

test('a power cut gets the electricity company lines, then the state service', () => {
  const data = { X: [{ for: 'general', label: 'g' }, { for: 'electricity', label: 'e' }] };
  assert.deepEqual(channelsFor(data, 'X', 'electricity').map((c) => c.label), ['e', 'g']);
});

test('a channel limited to one problem is not offered for another', () => {
  const data = { X: [
    { for: 'general', label: 'g' }, { for: 'municipal', label: 'rubbish', only: ['garbage'] },
  ] };
  assert.deepEqual(channelsFor(data, 'X', 'garbage').map((c) => c.label), ['rubbish', 'g']);
  assert.deepEqual(channelsFor(data, 'X', 'roads').map((c) => c.label), ['g']);
});

test('a dumping-report line is not passed off as a garbage collection complaint line', () => {
  assert.ok(!(STATE_CHANNELS.Kerala ?? []).some((c) => /dumping/i.test(c.label)));
});
