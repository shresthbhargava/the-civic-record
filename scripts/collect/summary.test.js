import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarise } from './summary.js';

const officers = (rows) => ({ meta: {}, rows });
const mps = (rows) => ({ meta: {}, rows });

test('a changed officer is described as old to new', () => {
  const text = summarise([{
    label: 'State grievance officers',
    before: officers({ Karnataka: { name: 'Suma.S', post: 'Under Secretary' } }),
    after: officers({ Karnataka: { name: 'New Name', post: 'Deputy Secretary' } }),
    flagged: [],
  }]);
  assert.match(text, /Karnataka: Suma\.S \(Under Secretary\) → New Name \(Deputy Secretary\)/);
  assert.match(text, /Nothing here is live until this pull request is merged\./);
});

test('a name withheld because a title was printed says so', () => {
  const text = summarise([{
    label: 'State grievance officers',
    before: officers({ Punjab: { name: 'A Person', post: 'Secretary' } }),
    after: officers({ Punjab: { name: null, post: 'Secretary' } }),
    flagged: [],
  }]);
  assert.match(text, /Punjab: A Person \(Secretary\) → name withheld: title printed instead \(Secretary\)/);
});

test('added and removed MPs are listed', () => {
  const text = summarise([{
    label: 'Members of Parliament',
    before: mps([{ name: 'Old MP', party: 'P', partyShort: 'P', state: 'Goa', constituency: 'North Goa' }]),
    after: mps([{ name: 'New MP', party: 'Q', partyShort: 'Q', state: 'Goa', constituency: 'North Goa' },
      { name: 'Second MP', party: 'Q', partyShort: 'Q', state: 'Goa', constituency: 'South Goa' }]),
    flagged: [],
  }]);
  assert.match(text, /Goa, North Goa: Old MP \(P\) → New MP \(Q\)/);
  assert.match(text, /Added: Goa, South Goa: Second MP \(Q\)/);
});

test('a failed source comes before any change, with its message', () => {
  const text = summarise([
    { label: 'State grievance officers', before: officers({ Goa: { name: 'A', post: 'B' } }), after: officers({ Goa: { name: 'C', post: 'B' } }), flagged: [] },
    { label: 'Members of Parliament', failed: 'MP list not updated: answered 403', flagged: [] },
  ]);
  assert.ok(text.indexOf('answered 403') < text.indexOf('Goa: A'));
});

test('flagged items appear under a heading of their own', () => {
  const text = summarise([{ label: 'State grievance officers', before: null, after: null, flagged: ['Ladakh: "Joint Secretary" reads as a job title'] }]);
  assert.match(text, /## Check these\n- Ladakh: "Joint Secretary" reads as a job title/);
});

test('nothing to report says so', () => {
  assert.equal(summarise([{ label: 'X', before: officers({}), after: officers({}), flagged: [] }]), 'No changes.');
});
