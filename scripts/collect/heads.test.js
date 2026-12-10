import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tidyHead } from './heads.js';

test('a person read next to the post is kept as the name', () => {
  assert.deepEqual(tidyHead('Shri A. Sample, IAS', 'District Collector'), { name: 'Shri A. Sample, IAS', post: 'District Collector' });
});

test('an office or department in the name cell is not taken for a person', () => {
  for (const office of ['LAND REVENUE & DISASTER MANAGEMENT DEPARTMENT', 'Office of the Collector', 'Directorate of Land Records', 'Government of Sikkim']) {
    assert.equal(tidyHead(office, 'District Collector').name, null, office);
  }
});
