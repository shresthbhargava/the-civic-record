// Nodal Public Grievance Officer for each state government, from the central government's list.
// The file below is written by scripts/collect/officers.js and changes only through a reviewed pull request.
// It holds a name (null where the list prints a job title instead) and a post: never phone numbers,
// email addresses or postal addresses. This site shows who is answerable, not how to reach a person.
import data from '../data/state-officers.json' with { type: 'json' };
import checked from '../data/checked.json' with { type: 'json' };
import { latestDate } from './freshness.js';

export const OFFICERS_SOURCE = {
  url: data.meta.source,
  pageUpdated: data.meta.pageUpdated,
  readOn: data.meta.collectedOn,
  // The last time the robot found the official list matching this data
  checkedOn: latestDate(checked.officers, data.meta.collectedOn),
};

export const STATE_OFFICERS = data.rows;

export const officerFor = (state) => STATE_OFFICERS[state] ?? null;
