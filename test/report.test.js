import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMinWords, reportQuery, groupBySection, talkPageText } from '../docs/report.js';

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

const result = {
  minWords: 40,
  flagged: [
    { index: 1, section: null, words: 45, excerpt: 'Вступний абзац…' },
    { index: 7, section: 'Історія', words: 62, excerpt: 'Перші згадки' },
  ],
};

test('talk-page text is Ukrainian on uk.wikipedia', () => {
  assert.equal(talkPageText({ lang: 'uk', title: 'Київ', revid: 123, result }), [
    'Абзаци без джерел понад 40 сл. у статті [[Київ]], версія [[Special:PermanentLink/123|123]]. Знайдено за допомогою [https://github.com/consagenik/unsourced-finder unsourced-finder].',
    '* [[Київ|вступ]]: «<nowiki>Вступний абзац…</nowiki>» (слів: 45)',
    '* [[Київ#Історія|Історія]]: «<nowiki>Перші згадки</nowiki>» (слів: 62)',
  ].join('\n'));
});

test('talk-page text is English on every other wiki', () => {
  for (const lang of ['en', 'de']) {
    assert.equal(talkPageText({ lang, title: 'Kyiv', revid: 9, result: { ...result, minWords: 60 } }), [
      'Paragraphs without citations over 60 words in [[Kyiv]], revision [[Special:PermanentLink/9|9]]. Found with [https://github.com/consagenik/unsourced-finder unsourced-finder].',
      '* [[Kyiv|lead]]: "<nowiki>Вступний абзац…</nowiki>" (45 words)',
      '* [[Kyiv#Історія|Історія]]: "<nowiki>Перші згадки</nowiki>" (62 words)',
    ].join('\n'), lang);
  }
});

import { formatFromName } from '../docs/report.js';

test('formatFromName maps extensions like the CLI', () => {
  assert.equal(formatFromName('gaps.wiki'), 'wikitext');
  assert.equal(formatFromName('a.WIKITEXT'), 'wikitext');
  assert.equal(formatFromName('notes.md'), 'markdown');
  assert.equal(formatFromName('x.y.markdown'), 'markdown');
  assert.equal(formatFromName('article.txt'), undefined);
  assert.equal(formatFromName('README'), undefined);
});

import { reportQuery as query, withUi, pickUi } from '../docs/report.js';

test('reportQuery carries ui when given', () => {
  assert.equal(query('uk', 'Київ', 40, 'en'), '?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2&ui=en');
  assert.equal(query('en', 'Kyiv', 60, 'uk'), '?wiki=en&page=Kyiv&min=60&ui=uk');
});

test('withUi sets ui and keeps the rest as written', () => {
  assert.equal(withUi('?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2&ui=uk&min=60', 'en'), '?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2&min=60&ui=en');
  assert.equal(withUi('', 'uk'), '?ui=uk');
  assert.equal(withUi('?ui=en', 'uk'), '?ui=uk');
});

test('pickUi: parameter, then stored choice, then browser languages', () => {
  assert.equal(pickUi({ param: 'uk', stored: 'en', languages: ['en'] }), 'uk');
  assert.equal(pickUi({ param: 'fr', stored: 'en', languages: ['uk'] }), 'en');
  assert.equal(pickUi({ param: null, stored: null, languages: ['en-GB', 'uk-UA'] }), 'uk');
  assert.equal(pickUi({ param: null, stored: null, languages: ['uk'] }), 'uk');
  assert.equal(pickUi({ param: null, stored: null, languages: ['en-GB', 'ukr'] }), 'en');
  assert.equal(pickUi({ param: null, stored: null, languages: [] }), 'en');
  assert.equal(pickUi({}), 'en');
});

test('talk-page excerpts are wrapped in nowiki', () => {
  const excerpt = 'Signed ~~~~ with [[link]] and {{cn}} <b>';
  const text = talkPageText({ lang: 'en', title: 'Kyiv', revid: 9, result: { minWords: 40, flagged: [{ index: 3, section: 'History', words: 50, excerpt }] } });
  assert.equal(text.split('\n')[1], `* [[Kyiv#History|History]]: "<nowiki>${excerpt}</nowiki>" (50 words)`);
  const uk = talkPageText({ lang: 'uk', title: 'Київ', revid: 9, result: { minWords: 40, flagged: [{ index: 3, section: null, words: 50, excerpt }] } });
  assert.equal(uk.split('\n')[1], `* [[Київ|вступ]]: «<nowiki>${excerpt}</nowiki>» (слів: 50)`);
});

import { wikiCode } from '../docs/report.js';

test('wikiCode accepts address codes and refuses anything else', () => {
  assert.equal(wikiCode('be'), 'be');
  assert.equal(wikiCode(' ZH-yue '), 'zh-yue');
  assert.equal(wikiCode('simple'), 'simple');
  for (const bad of ['', 'b', '!!', '1a', 'uk.wikipedia', 'a'.repeat(17), null, undefined]) assert.equal(wikiCode(bad), null, String(bad));
});

import { paragraphMap } from '../docs/report.js';
import { EXAMPLES } from '../docs/examples.js';

test('paragraphMap marks each paragraph in order', () => {
  const p = (sourced, words) => ({ sourced, words });
  assert.equal(paragraphMap([p(true, 90), p(false, 41), p(false, 40), p(true, 3)], 40), 'slxs');
  assert.equal(paragraphMap([], 40), '');
});

test('examples data has one map letter per paragraph and a matching percent', () => {
  assert.equal(EXAMPLES.length, 5);
  for (const e of EXAMPLES) {
    assert.match(e.map, /^[slx]+$/, e.title);
    assert.equal(e.map.length, e.total, e.title);
    assert.equal(e.sourcedPercent, Math.round((100 * e.map.split('s').length - 100) / e.total), e.title);
  }
});
