import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readLink, linkQuery } from './link.js';

test('a link opens the same state, problem and answer', () => {
  const choice = { state: 'Delhi', problem: 'water', option: 'water-none', lang: 'hi' };
  assert.deepEqual(readLink(linkQuery(choice)), choice);
});

test('outside Delhi there is no finer option to carry', () => {
  assert.deepEqual(readLink('?state=Uttar+Pradesh&problem=roads&option=road-main'),
    { state: 'Uttar Pradesh', problem: 'roads', option: '', lang: '' });
});

test('anything the site does not know is ignored, not shown', () => {
  assert.deepEqual(readLink('?state=Narnia&problem=roads&lang=xx'), { state: '', problem: '', option: '', lang: '' });
  assert.deepEqual(readLink('?state=Goa&problem=%3Cscript%3E'), { state: 'Goa', problem: '', option: '', lang: '' });
  assert.deepEqual(readLink('?state=toString'), { state: '', problem: '', option: '', lang: '' });
  assert.deepEqual(readLink(''), { state: '', problem: '', option: '', lang: '' });
});

test('an empty choice leaves a clean address, and unrelated parameters are kept', () => {
  assert.equal(linkQuery({}), '');
  assert.equal(linkQuery({ state: '' }, '?utm=1&state=Goa'), '?utm=1');
});

test('English is the default, so it is not written in the link', () => {
  assert.equal(linkQuery({ state: 'Goa', lang: 'en' }), '?state=Goa');
});

test('only the two languages the help desk has can come from a link', () => {
  assert.equal(readLink('?lang=hi').lang, 'hi');
  assert.equal(readLink('?lang=ta').lang, '');
});
