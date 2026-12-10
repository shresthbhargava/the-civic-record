import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRecent, tickerItems } from './headlines.js';

const now = new Date(2026, 11, 5, 12, 0);
const article = (publishedAt, extra = {}) => ({ id: 1, title: 'A headline', sourceName: 'A Paper', publishedAt, ...extra });

test('a headline from the last seven days is shown with its source and date', () => {
  assert.deepEqual(tickerItems([article('2026-12-03T09:00:00')], now),
    [{ id: 1, title: 'A headline', source: 'A Paper', date: '3 Dec' }]);
});

test('an older headline is left out', () => {
  assert.deepEqual(tickerItems([article('2026-06-20T13:32:20'), article('2026-11-27T09:00:00')], now), []);
});

test('a headline that cannot be sourced or dated is left out', () => {
  const unusable = [
    article('2026-12-04T09:00:00', { sourceName: '' }),
    article('2026-12-04T09:00:00', { title: null }),
    article(null),
    article('not a date'),
  ];
  assert.deepEqual(tickerItems(unusable, now), []);
  assert.deepEqual(tickerItems(null, now), []);
});

test('dates are understood as text or as number lists', () => {
  assert.equal(isRecent('2026-12-01', now), true);
  assert.equal(isRecent([2026, 12, 4, 8, 30], now), true);
  assert.equal(isRecent([2026, 6, 20, 13, 32, 20], now), false);
  assert.equal(isRecent('2027-01-15T00:00:00', now), false);
});
