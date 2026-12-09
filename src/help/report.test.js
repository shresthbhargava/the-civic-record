import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportLink } from './report.js';

const card = { card: 'Public grievance officer, Delhi government', post: 'Section Officer', name: 'Sh. Upender', source: 'https://pgportal.gov.in/Home/NodalPgOfficersState', checkedOn: '9 December 2026' };

test('the link opens a new issue on the project', () => {
  const url = new URL(reportLink(card));
  assert.equal(url.origin + url.pathname, 'https://github.com/shresthbhargava/the-civic-record/issues/new');
  assert.match(url.searchParams.get('title'), /Wrong name or post: Public grievance officer, Delhi government/);
});

test('the issue names exactly what the card shows', () => {
  const body = new URL(reportLink(card)).searchParams.get('body');
  for (const part of ['Section Officer', 'Sh. Upender', 'pgportal.gov.in', '9 December 2026']) assert.ok(body.includes(part), part);
});

test('the issue asks for an official link and warns against personal details', () => {
  const body = new URL(reportLink(card)).searchParams.get('body');
  assert.match(body, /official page/);
  assert.match(body, /Do not include phone numbers, email addresses or other personal details/);
});

test('a card without a name says so', () => {
  const body = new URL(reportLink({ ...card, name: null })).searchParams.get('body');
  assert.match(body, /no name shown/);
});
