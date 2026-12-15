import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMinWords, reportQuery, groupBySection } from '../docs/report.js';

test('parseMinWords accepts positive whole numbers only', () => {
  assert.equal(parseMinWords('60'), 60);
  assert.equal(parseMinWords(' 7 '), 7);
  assert.equal(parseMinWords(1), 1);
  for (const bad of ['', 'abc', '0', '-5', '2.5', '1e3', null, undefined]) assert.equal(parseMinWords(bad), null, String(bad));
});

test('reportQuery adds min only when it is not 40', () => {
  assert.equal(reportQuery('uk', 'Київ', 40), '?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2');
  assert.equal(reportQuery('en', 'New York City', 60), '?wiki=en&page=New%20York%20City&min=60');
});

test('groupBySection keeps article order and splits repeated sections', () => {
  const p = (index, section) => ({ index, section });
  assert.deepEqual(groupBySection([p(1, null), p(2, null), p(3, 'A'), p(4, 'B'), p(5, 'A')]).map((g) => [g.section, g.items.map((i) => i.index)]), [
    [null, [1, 2]], ['A', [3]], ['B', [4]], ['A', [5]],
  ]);
  assert.deepEqual(groupBySection([]), []);
});
