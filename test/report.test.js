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

// The quoted text comes from paragraphs, in full: the lead is longer than the 120-character excerpt.
const LEAD = 'Вступний абзац про місто, його назву, розташування на обох берегах Дніпра й роль столиці, достатньо довгий, щоб перевищити сто двадцять символів уривка.';
const result = {
  minWords: 40,
  flagged: [
    { index: 1, section: null, words: 45, excerpt: 'Вступний абзац…' },
    { index: 7, section: 'Історія', words: 62, excerpt: 'Перші згадки' },
  ],
  paragraphs: [
    { index: 1, text: LEAD },
    { index: 2, text: 'Абзац з джерелом.' },
    { index: 7, text: 'Перші згадки про місто.' },
  ],
};

test('talk-page text is Ukrainian on uk.wikipedia', () => {
  assert.equal(talkPageText({ lang: 'uk', title: 'Київ', revid: 123, result }), [
    'Абзаци без джерел понад 40 сл. у статті [[Київ]], версія [[Special:PermanentLink/123|123]]. Знайдено за допомогою [https://github.com/consagenik/unsourced-finder unsourced-finder].',
    `* [[Київ|вступ]]: «<nowiki>${LEAD}</nowiki>» (слів: 45)`,
    '* [[Київ#Історія|Історія]]: «<nowiki>Перші згадки про місто.</nowiki>» (слів: 62)',
  ].join('\n'));
});

test('talk-page text is English on every other wiki', () => {
  for (const lang of ['en', 'de']) {
    assert.equal(talkPageText({ lang, title: 'Kyiv', revid: 9, result: { ...result, minWords: 60 } }), [
      'Paragraphs without citations over 60 words in [[Kyiv]], revision [[Special:PermanentLink/9|9]]. Found with [https://github.com/consagenik/unsourced-finder unsourced-finder].',
      `* [[Kyiv|lead]]: "<nowiki>${LEAD}</nowiki>" (45 words)`,
      '* [[Kyiv#Історія|Історія]]: "<nowiki>Перші згадки про місто.</nowiki>" (62 words)',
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

test('reportQuery adds view=full between min and ui, nothing for the list view', () => {
  assert.equal(query('en', 'Kyiv', 60, 'uk', 'full'), '?wiki=en&page=Kyiv&min=60&view=full&ui=uk');
  assert.equal(query('en', 'Kyiv', 40, 'en', 'full'), '?wiki=en&page=Kyiv&view=full&ui=en');
  assert.equal(query('en', 'Kyiv', 60, 'uk', 'list'), '?wiki=en&page=Kyiv&min=60&ui=uk');
  assert.equal(query('en', 'Kyiv', 60, 'uk', undefined), '?wiki=en&page=Kyiv&min=60&ui=uk');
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
  const text = talkPageText({ lang: 'en', title: 'Kyiv', revid: 9, result: { minWords: 40, flagged: [{ index: 3, section: 'History', words: 50, excerpt }], paragraphs: [{ index: 3, text: excerpt }] } });
  assert.equal(text.split('\n')[1], `* [[Kyiv#History|History]]: "<nowiki>${excerpt}</nowiki>" (50 words)`);
  const uk = talkPageText({ lang: 'uk', title: 'Київ', revid: 9, result: { minWords: 40, flagged: [{ index: 3, section: null, words: 50, excerpt }], paragraphs: [{ index: 3, text: excerpt }] } });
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
  assert.deepEqual(Object.keys(EXAMPLES), ['uk', 'en']);
  for (const [lang, set] of Object.entries(EXAMPLES)) for (const e of set) assert.equal(e.lang, lang, e.title);
  assert.equal(EXAMPLES.uk.length, 5);
  assert.equal(EXAMPLES.en.length, 5);
  for (const e of [...EXAMPLES.uk, ...EXAMPLES.en]) {
    assert.match(e.map, /^[slx]+$/, e.title);
    assert.equal(e.map.length, e.total, e.title);
    assert.equal(e.sourcedPercent, Math.round((100 * e.map.split('s').length - 100) / e.total), e.title);
  }
});

import { scriptWiki, guessWikis, findArticle } from '../docs/report.js';
import { fetchArticle, WikipediaError } from '../src/wikipedia.js';

test('scriptWiki guesses the wiki from the letters of a title', () => {
  const cases = [
    ['Фотосинтез', 'uk'], ['Photosynthesis', 'en'], ['Señor', 'en'], ['ひまわり', 'ja'], ['コーヒー', 'ja'],
    ['東京タワー', 'ja'], ['東京', 'zh'], ['光合作用', 'zh'], ['광합성', 'ko'], ['Φωτοσύνθεση', 'el'], ['قهوة', 'ar'],
    ['קפה', 'he'], ['ყავა', 'ka'], ['Սուրճ', 'hy'], ['กาแฟ', 'th'], ['कॉफ़ी', 'hi'], ['Київ 2024', 'uk'],
  ];
  for (const [title, wiki] of cases) assert.equal(scriptWiki(title), wiki, title);
  for (const title of ['Kyiv Київ', 'ЖЖ live', 'ቡና', '2024', '', '  ', null]) assert.equal(scriptWiki(title), null, String(title));
});

test('guessWikis lists the guess, the UI language and en, without repeats', () => {
  assert.deepEqual(guessWikis('Photosynthesis', 'en'), ['en']);
  assert.deepEqual(guessWikis('Photosynthesis', 'uk'), ['en', 'uk']);
  assert.deepEqual(guessWikis('Фотосинтез', 'uk'), ['uk', 'en']);
  assert.deepEqual(guessWikis('Фотосинтез', 'en'), ['uk', 'en']);
  assert.deepEqual(guessWikis('ひまわり', 'uk'), ['ja', 'uk', 'en']);
  assert.deepEqual(guessWikis('東京', 'uk'), ['zh', 'ja', 'uk', 'en']);
  assert.deepEqual(guessWikis('Kyiv Київ', 'uk'), ['uk', 'en']);
  assert.deepEqual(guessWikis('', 'uk'), ['uk', 'en']);
  assert.deepEqual(guessWikis('', 'en'), ['en']);
});

// A fetch double for the parse API: wiki code -> 'found', 'missing', 'network' or 'rate'.
function fakeWikipedia(answers) {
  const asked = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const lang = new URL(url).hostname.split('.')[0];
    asked.push(lang);
    const answer = answers[lang] ?? 'missing';
    if (answer === 'network') throw new TypeError('fetch failed');
    if (answer === 'rate') return new Response('', { status: 429 });
    const body = answer === 'found'
      ? { parse: { title: 'Фотосинтез', revid: 7, wikitext: 'Text.' } }
      : { error: { code: 'missingtitle', info: 'missing' } };
    return new Response(JSON.stringify(body), { status: 200 });
  };
  return { asked, restore: () => { globalThis.fetch = original; } };
}
const loadTitle = (lang) => fetchArticle(lang, 'Фотосинтез');

test('findArticle moves to the next wiki only when the article is missing', async () => {
  const api = fakeWikipedia({ uk: 'missing', en: 'found' });
  try {
    const { lang, article } = await findArticle(['uk', 'en', 'de'], loadTitle);
    assert.equal(lang, 'en');
    assert.equal(article.revid, 7);
    assert.deepEqual(api.asked, ['uk', 'en']);
  } finally {
    api.restore();
  }
});

test('findArticle tries at most three wikis and names them when none has the title', async () => {
  const api = fakeWikipedia({});
  try {
    await assert.rejects(findArticle(['zh', 'ja', 'uk', 'en'], loadTitle), (e) => {
      assert.equal(e.code, 'notFound');
      assert.deepEqual(e.tried, ['zh', 'ja', 'uk']);
      return true;
    });
    assert.deepEqual(api.asked, ['zh', 'ja', 'uk']);
  } finally {
    api.restore();
  }
});

test('findArticle stops at once on a network error or a rate limit', async () => {
  for (const [answer, code] of [['network', 'network'], ['rate', 'rateLimited']]) {
    const api = fakeWikipedia({ uk: answer, en: 'found' });
    try {
      await assert.rejects(findArticle(['uk', 'en'], loadTitle), (e) => e instanceof WikipediaError && e.code === code);
      assert.deepEqual(api.asked, ['uk'], answer);
    } finally {
      api.restore();
    }
  }
});
