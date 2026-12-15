import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupBySection } from '../docs/report.js';

test('groupBySection keeps article order and splits repeated sections', () => {
  const p = (index, section) => ({ index, section });
  assert.deepEqual(groupBySection([p(1, null), p(2, null), p(3, 'A'), p(4, 'B'), p(5, 'A')]).map((g) => [g.section, g.items.map((i) => i.index)]), [
    [null, [1, 2]], ['A', [3]], ['B', [4]], ['A', [5]],
  ]);
  assert.deepEqual(groupBySection([]), []);
});
