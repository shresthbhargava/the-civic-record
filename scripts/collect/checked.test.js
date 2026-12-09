import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordChecks } from './checked.js';

const today = new Date('2026-12-09T06:00:00Z');
const file = (content) => {
  const path = join(mkdtempSync(join(tmpdir(), 'checked-')), 'checked.json');
  if (content) writeFileSync(path, JSON.stringify(content));
  return path;
};
const data = (collectedOn) => ({ meta: { collectedOn }, rows: {} });

test('a source that matched, last confirmed three weeks or more ago, is marked confirmed today', () => {
  const path = file({ officers: '18 November 2026' });
  recordChecks([{ key: 'officers', label: 'Officers', changed: false, after: data('1 November 2026') }], today, path);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).officers, '9 December 2026');
});

test('a recent confirmation is not renewed on its own, so there is no weekly date-only pull request', () => {
  const path = file({ officers: '1 December 2026' });
  recordChecks([{ key: 'officers', label: 'Officers', changed: false, after: data('1 November 2026') }], today, path);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).officers, '1 December 2026');
});

test('when another source changed, a matching source is renewed in the same pull request', () => {
  const path = file({ officers: '1 December 2026', mps: '1 December 2026' });
  recordChecks([
    { key: 'officers', label: 'Officers', changed: false, after: data('1 November 2026') },
    { key: 'mps', label: 'MPs', changed: true, after: data('9 December 2026') },
  ], today, path);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).officers, '9 December 2026');
});

test('a first run with no record writes one', () => {
  const path = file(null);
  recordChecks([{ key: 'mps', label: 'MPs', changed: false, after: data('1 November 2026') }], today, path);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).mps, '9 December 2026');
});

test('a source with changes waiting for review keeps its old date', () => {
  const path = file({ officers: '1 December 2026' });
  recordChecks([{ key: 'officers', label: 'Officers', changed: true, after: data('9 December 2026') }], today, path);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).officers, '1 December 2026');
});

test('a failed source keeps its old date', () => {
  const path = file({ mps: '1 December 2026' });
  recordChecks([{ key: 'mps', label: 'MPs', failed: 'answered 503', changed: false, after: data('1 November 2026') }], today, path);
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).mps, '1 December 2026');
});

test('a source not confirmed for four weeks is flagged', () => {
  const path = file({ mps: '1 November 2026' });
  const flags = recordChecks([{ key: 'mps', label: 'Members of Parliament', failed: 'answered 503', after: data('1 October 2026') }], today, path);
  assert.deepEqual(flags, ['Members of Parliament: not confirmed against the official source for 38 days']);
});

test('a newer collection date counts as confirmed', () => {
  const path = file({ mps: '1 November 2026' });
  const flags = recordChecks([{ key: 'mps', label: 'MPs', failed: 'x', after: data('5 December 2026') }], today, path);
  assert.deepEqual(flags, []);
});
