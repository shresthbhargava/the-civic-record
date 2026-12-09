import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageInWords, isStale, latestDate } from './freshness.js';

const today = new Date('2026-12-09T10:00:00+05:30');

test('recent dates read in days', () => {
  assert.equal(ageInWords('9 December 2026', today), 'today');
  assert.equal(ageInWords('8 December 2026', today), 'yesterday');
  assert.equal(ageInWords('6 December 2026', today), '3 days ago');
});

test('older dates read in weeks, months and years', () => {
  assert.equal(ageInWords('18 November 2026', today), '3 weeks ago');
  assert.equal(ageInWords('1 September 2026', today), '3 months ago');
  assert.equal(ageInWords('1 November 2025', today), 'over a year ago');
});

test('a date that cannot be read gives no age', () => {
  assert.equal(ageInWords('soon', today), null);
  assert.equal(ageInWords(null, today), null);
});

test('data is stale after 60 days', () => {
  assert.equal(isStale('10 October 2026', today), false);
  assert.equal(isStale('9 October 2026', today), true);
  assert.equal(isStale(null, today), false);
});

test('the latest of several dates is chosen', () => {
  assert.equal(latestDate('5 December 2026', '9 December 2026', null), '9 December 2026');
  assert.equal(latestDate(null, undefined), null);
});
