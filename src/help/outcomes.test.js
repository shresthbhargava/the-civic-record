import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outcomeText } from './outcomes.js';

test('totals read as plain counts with the median when there is one', () => {
  assert.equal(
    outcomeText({ state: 'Kerala', tracked: 38, resolved: 21, medianDays: 9, minimum: 5 }),
    'Kerala: 38 complaints tracked here, 21 marked resolved, in a median of 9 days.',
  );
});

test('only the tracked count shows until enough different people have marked one resolved', () => {
  assert.equal(
    outcomeText({ state: 'Goa', tracked: 6, minimum: 5 }),
    'Goa: 6 complaints tracked here.',
  );
});

test('one complaint and one day read in the singular', () => {
  assert.equal(
    outcomeText({ state: 'Goa', tracked: 6, resolved: 5, medianDays: 1, minimum: 5 }),
    'Goa: 6 complaints tracked here, 5 marked resolved, in a median of 1 day.',
  );
});

test('below the minimum it says so instead of showing numbers', () => {
  assert.equal(
    outcomeText({ state: 'Sikkim', minimum: 5 }),
    'Sikkim: fewer than 5 people have tracked a complaint here so far, so no totals yet.',
  );
});

test('nothing to say without an answer', () => {
  assert.equal(outcomeText(null), null);
});
