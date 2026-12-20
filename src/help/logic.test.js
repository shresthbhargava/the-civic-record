import test from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEMS, CHECKED_ON } from './data.js';
import { complaintText, followUp, rtiText } from './logic.js';

const options = PROBLEMS.flatMap((p) => p.options);

test('covers the six problems', () => {
  assert.deepEqual(PROBLEMS.map((p) => p.id), ['roads', 'garbage', 'water', 'drains', 'streetlights', 'electricity']);
});

test('every answer names who, how to reach them, and an https source', () => {
  for (const option of options) {
    assert.ok(option.body && option.label, option.id);
    assert.ok(option.channels.length > 0, option.id);
    assert.ok(option.source.url.startsWith('https://'), option.id);
  }
  assert.ok(CHECKED_ON);
});

test('a time limit is overdue only after its last day', () => {
  const complaint = { filedOn: '2026-12-01', hours: 72 };
  assert.deepEqual(followUp(complaint, '2026-12-04'), { state: 'waiting', due: '2026-12-04', days: 3 });
  assert.equal(followUp(complaint, '2026-12-05').state, 'overdue');
});

test('twelve hours rounds up to the next day, across a month end', () => {
  assert.equal(followUp({ filedOn: '2026-12-31', hours: 12 }, '2026-12-31').due, '2027-01-01');
});

test('no published limit means no due date is invented', () => {
  assert.deepEqual(followUp({ filedOn: '2026-12-01', hours: null }, '2026-12-11'), { state: 'no-limit', due: null, days: 10 });
});

test('drafts include what the citizen typed and leave visible blanks otherwise', () => {
  const text = complaintText({ body: 'MCD', problem: 'Garbage not collected', location: 'Lane 4', since: '', details: '' });
  assert.match(text, /MCD/);
  assert.match(text, /Lane 4/);
  assert.match(text, /\[since when\]/);
  const rti = rtiText({ body: 'MCD', reference: 'AB12', filedOn: '2026-12-01', problem: 'Garbage not collected' });
  assert.match(rti, /AB12/);
  assert.match(rti, /Right to Information Act, 2005/);
});

test('a draft with no known office leaves a blank to fill, not a vague phrase', () => {
  const text = complaintText({ body: '', problem: 'Water supply', location: '', since: '', details: '' });
  assert.match(text, /^To: \[name of the office\]/);
});

import { matchProblem } from './logic.js';

test('a typed sentence selects the one problem it is about', () => {
  assert.equal(matchProblem('big pothole on my road'), 'roads');
  assert.equal(matchProblem('kachra nahi utha raha'), 'garbage');
  assert.equal(matchProblem('Street light not working'), 'streetlights');
  assert.equal(matchProblem('gali mein sewer overflow'), 'drains');
  assert.equal(matchProblem('no paani since morning'), 'water');
});

test('an unclear or mixed sentence selects nothing', () => {
  assert.equal(matchProblem('hello'), null);
  assert.equal(matchProblem(''), null);
  assert.equal(matchProblem('road and garbage'), null);
});

test('a power cut is told apart from a dead streetlight', () => {
  assert.equal(matchProblem('light nahi aa rahi subah se'), 'electricity');
  assert.equal(matchProblem('bijli chali gayi'), 'electricity');
  assert.equal(matchProblem('power cut in my area'), 'electricity');
  assert.equal(matchProblem('बिजली नहीं है'), 'electricity');
  assert.equal(matchProblem('street light nahi jal rahi'), 'streetlights');
  assert.equal(matchProblem('gali ki light kharab hai'), 'streetlights');
});

test('a regulator limit that depends on the fault never becomes an invented due date', () => {
  const power = PROBLEMS.find((p) => p.id === 'electricity');
  for (const option of power.options) assert.equal(option.time?.hours ?? null, null, option.id);
});
