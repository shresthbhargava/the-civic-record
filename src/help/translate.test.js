import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { translate, dateIn } from './translate.js';
import { HINDI } from './hindi.js';
import { PROBLEMS, USUALLY } from './data.js';
import { STATE_OFFICERS } from './states.js';
import { ageInWords } from './freshness.js';
import { complaintText, rtiText } from './logic.js';

const here = new URL('.', import.meta.url);
const blanks = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

// Every sentence written as t('…') or say('…') in the help desk
const written = readdirSync(here).filter((f) => /\.jsx?$/.test(f) && !/test|hindi|translate/.test(f)).flatMap((file) =>
  [...readFileSync(new URL(file, here), 'utf8').matchAll(/\b(?:t|say)\(\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g)]
    .map((m) => ({ file, text: m[1].slice(1, -1).replace(/\\(.)/g, '$1') })));

test('every sentence in the help desk has a Hindi version', () => {
  assert.ok(written.length > 80, `only ${written.length} sentences found, so this test is not reading them`);
  const missing = written.filter(({ text }) => !Object.hasOwn(HINDI, text)).map(({ file, text }) => `${file}: ${text}`);
  assert.deepEqual(missing, []);
});

test('problems, options, offices, limits and states have a Hindi version', () => {
  const texts = [
    ...Object.values(USUALLY), ...Object.keys(STATE_OFFICERS),
    ...PROBLEMS.flatMap((p) => [p.name, p.question, ...p.options.flatMap((o) =>
      [o.label, o.body, o.note, o.post, o.time?.text, ...o.channels.map((c) => c.label).filter((l) => !l.includes('@'))])]),
  ].filter(Boolean);
  assert.deepEqual([...new Set(texts)].filter((text) => !Object.hasOwn(HINDI, text)), []);
});

test('a translation keeps the same blanks, and none is left over', () => {
  for (const [english, hindi] of Object.entries(HINDI)) {
    assert.deepEqual(blanks(hindi), blanks(english), english);
    assert.match(hindi, /\p{Script=Devanagari}/u, english);
  }
});

test('English is shown when a language has no version', () => {
  assert.equal(translate('en', 'Copied'), 'Copied');
  assert.equal(translate('ta', 'Copied'), 'Copied');
  assert.equal(translate('hi', 'Some new sentence'), 'Some new sentence');
  assert.equal(translate('hi', 'constructor'), 'constructor');
});

test('blanks take words, numbers or a link', () => {
  assert.equal(translate('en', 'Call {number}', { number: 1916 }), 'Call 1916');
  const link = createElement('a', { href: 'x' }, 'list');
  const parts = translate('en', 'Source: {link}.', { link });
  assert.deepEqual(parts.props.children, ['Source: ', link, '.']);
});

test('dates and ages read naturally in Hindi', () => {
  assert.equal(dateIn('hi', '9 December 2026'), '9 दिसंबर 2026');
  assert.equal(dateIn('en', '9 December 2026'), '9 December 2026');
  const now = new Date('2026-12-12T12:00:00Z');
  assert.equal(ageInWords('9 December 2026', now), '3 days ago');
  assert.equal(ageInWords('9 December 2026', now, (text, params) => translate('hi', text, params)), '3 दिन पहले');
});

test('the drafts can be written in Hindi, with the same facts and blanks', () => {
  const hi = (text, params) => translate('hi', text, params);
  const letter = complaintText({ body: 'दिल्ली जल बोर्ड', problem: 'पानी की आपूर्ति', location: 'गली 4', since: '', details: '' }, hi);
  assert.match(letter, /^सेवा में: दिल्ली जल बोर्ड/);
  assert.match(letter, /गली 4/);
  assert.match(letter, /\[कब से\]/);
  const rti = rtiText({ body: 'MCD', problem: 'कूड़ा', reference: 'AB12', filedOn: '2026-12-01' }, hi);
  assert.match(rti, /सूचना का अधिकार अधिनियम, 2005/);
  assert.match(rti, /AB12/);
});
