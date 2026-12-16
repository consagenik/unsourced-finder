import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/analyze.js';

const words = (n, w = 'слово') => Array(n).fill(w).join(' ');
const wiki = (text, opts) => analyze(text, { format: 'wikitext', ...opts });
const md = (text, opts) => analyze(text, { format: 'markdown', ...opts });

test('detects the format', () => {
  assert.equal(analyze('== Розділ ==\nтекст').format, 'wikitext');
  assert.equal(analyze('текст<ref>x</ref>').format, 'wikitext');
  assert.equal(analyze('{{cn}}').format, 'wikitext');
  assert.equal(analyze('[[посилання]]').format, 'wikitext');
  assert.equal(analyze('# Заголовок\n\nтекст [1]').format, 'markdown');
});

test('40 unsourced words are not flagged, 41 are', () => {
  assert.equal(wiki(words(40)).flagged.length, 0);
  const r = wiki(words(41));
  assert.equal(r.flagged.length, 1);
  assert.equal(r.flagged[0].words, 41);
  assert.equal(md(words(40)).flagged.length, 0);
  assert.equal(md(words(41)).flagged.length, 1);
});

test('minWords moves the boundary', () => {
  assert.equal(wiki(words(10), { minWords: 10 }).flagged.length, 0);
  assert.equal(wiki(words(11), { minWords: 10 }).flagged.length, 1);
});

test('every wikitext source kind makes a paragraph sourced', () => {
  for (const src of [
    '<ref>Приклад джерела, с. 1.</ref>',
    '<ref name="a">Приклад</ref>',
    '<ref name="a" />',
    '<ref name=b/>',
    '<REF NAME=b />',
    '{{sfn|Приклад|2020|с=1}}',
    '{{Sfnp|Приклад|2020}}',
    '{{sfnm|1a1=Приклад}}',
    '{{harv|Приклад|2020}}',
    '{{Harvnb|Приклад|2020}}',
    '{{harvp|Приклад|2020}}',
    '{{r|a}}',
    '{{R|a}}',
  ]) {
    const r = wiki(`${words(50)}.${src}`);
    assert.equal(r.sourcedParagraphs, 1, src);
    assert.equal(r.flagged.length, 0, src);
  }
});

test('markdown [1] and [^1] are sources', () => {
  assert.equal(md(`${words(50)}.[1]`).sourcedParagraphs, 1);
  assert.equal(md(`${words(50)}.[^1]`).sourcedParagraphs, 1);
  assert.equal(md(`${words(50)} [^note-a] кінець`).sourcedParagraphs, 1);
});

test('markdown reference-style links are not citations', () => {
  const r = md(`${words(44)} [текст][1]`);
  assert.equal(r.sourcedParagraphs, 0);
  assert.equal(r.flagged.length, 1);
  assert.equal(r.flagged[0].words, 45);
  assert.equal(md('слово [текст][1] кінець', { minWords: 0 }).flagged[0].excerpt, 'слово текст кінець');
  // Adjacent citations still count: the first one is not preceded by `]`.
  assert.equal(md(`${words(44)}.[1][2]`).sourcedParagraphs, 1);
});

test('efn, links and lookalikes are not sources', () => {
  for (const [label, r] of [
    ['efn', wiki(`${words(50)}.{{efn|Примітка<ref>в примітці</ref>}}`)],
    ['rp', wiki(`${words(50)}.{{rp|12}}`)],
    ['references tag', wiki(`${words(50)} <references />`)],
    ['md link', md(`${words(50)} [текст](https://example.com)`)],
    ['md numeric link', md(`${words(50)} [1](https://example.com)`)],
  ]) {
    assert.equal(r.sourcedParagraphs, 0, label);
    assert.equal(r.flagged.length, 1, label);
  }
});

test('ref content does not count as words', () => {
  // A sourced paragraph is never flagged, so its count is read through a paragraph
  // whose only text is a ref (0 words, not counted) and through a ref inside a note.
  assert.equal(wiki(`<ref>${words(20, 'джерело')}</ref>`).totalParagraphs, 0);
  const r = wiki(`${words(30)}.{{efn|<ref>${words(20, 'джерело')}</ref>}}`, { minWords: 1 });
  assert.equal(r.flagged[0].words, 30);
  // Nor does it push a short sourced paragraph over the limit.
  assert.equal(wiki(`${words(30)}.<ref>${words(20, 'джерело')}</ref>`, { minWords: 1 }).sourcedParagraphs, 1);
});

test('service sections are skipped, subsections included', () => {
  const text = [
    '== Історія ==', words(50),
    '== References ==', words(50),
    '=== Sources ===', words(50),
    '==== Глибше ====', words(50),
    '== Примітки ==', words(50),
    '== Далі ==', words(50),
    '=== See also ===', words(50),
    '== Кінець ==', words(50),
  ].join('\n');
  const r = wiki(text);
  assert.deepEqual(r.flagged.map((f) => [f.index, f.section]), [[1, 'Історія'], [2, 'Далі'], [3, 'Кінець']]);
  assert.equal(r.totalParagraphs, 3);
});

test('service section names match case-insensitively after markup is stripped', () => {
  const r = wiki(`== [[Зовнішні посилання|зовнішні ПОСИЛАННЯ]] ==\n${words(50)}\n== '''Див. також''' ==\n${words(50)}`);
  assert.equal(r.totalParagraphs, 0);
  assert.equal(md(`## See Also\n\n${words(50)}`).totalParagraphs, 0);
});

test('headings and list items are not paragraphs and break runs', () => {
  const r = wiki([
    '== Розділ ==',
    words(30),
    '* пункт списку',
    words(30),
    '# нумерований',
    ': відступ',
    '; термін',
    words(30),
  ].join('\n'), { minWords: 1 });
  assert.equal(r.totalParagraphs, 3);
  assert.deepEqual(r.flagged.map((f) => f.words), [30, 30, 30]);

  const m = md([
    '# Заголовок',
    words(30),
    '- пункт',
    '* пункт',
    '+ пункт',
    '1. пункт',
    '[^1]: Приклад виноски, с. 9.',
    words(30),
    '###### Шостий рівень',
    words(5),
  ].join('\n'), { minWords: 1 });
  assert.equal(m.totalParagraphs, 3);
  assert.deepEqual(m.flagged.map((f) => [f.section, f.words]), [['Заголовок', 30], ['Заголовок', 30], ['Шостий рівень', 5]]);
});

test('a heading followed by text without a blank line still splits', () => {
  const r = wiki(`${words(20)}\n== Розділ ==\n${words(20)}`, { minWords: 1 });
  assert.deepEqual(r.flagged.map((f) => [f.section, f.words]), [[null, 20], ['Розділ', 20]]);
});

test('lines without a blank between them form one paragraph', () => {
  const r = wiki(`${words(25)}\n${words(25)}`);
  assert.equal(r.totalParagraphs, 1);
  assert.equal(r.flagged[0].words, 50);
});

test('emphasis at the start of a markdown line is not a list item', () => {
  const r = md(`**Жирний** ${words(45)}`);
  assert.equal(r.flagged[0].words, 46);
});

test('citation-needed markers are counted and are not sources', () => {
  const r = wiki([
    `${words(50)}{{citation needed|date=May 2024}}{{Cn}}`,
    '',
    `${words(10)}{{fact}}`,
    '',
    `${words(10)}<ref>Приклад</ref>{{Джерело?}}{{потрібне джерело}}`,
    '',
    '== Notes ==',
    `${words(50)}{{cn}}`,
  ].join('\n'));
  assert.equal(r.citationNeeded, 5);
  assert.equal(r.sourcedParagraphs, 1);
  assert.equal(r.flagged.length, 1);
  assert.equal(r.flagged[0].citationNeeded, 2);
});

test('empty and whitespace-only input', () => {
  for (const text of ['', '   \n\n\t\n']) {
    for (const format of ['wikitext', 'markdown']) {
      const r = analyze(text, { format });
      assert.equal(r.totalParagraphs, 0);
      assert.equal(r.sourcedPercent, null);
      assert.deepEqual(r.flagged, []);
    }
  }
  assert.deepEqual(Object.keys(analyze('')), [
    'format', 'minWords', 'totalParagraphs', 'sourcedParagraphs', 'sourcedPercent', 'citationNeeded', 'flagged', 'paragraphs',
  ]);
  assert.deepEqual(analyze('').paragraphs, []);
});

test('wikitext cleanup: comments, tables, files, categories, infobox, hatnotes', () => {
  const text = [
    '{{Infobox settlement',
    '| name = X',
    '| population = 5<ref>в картці</ref>',
    '| map = {{Мапа|{{Координати|1|2}}}}',
    '}}',
    '<!-- коментар',
    '',
    'через порожній рядок -->',
    `'''Лід''' ${words(43)}`,
    '__NOTOC__',
    '',
    '== Розділ ==',
    '{{Main|Інша стаття}} {{See also|Ще одна}}',
    '[[File:Мапа.png|thumb|Підпис з [[посиланням]] і <ref>джерелом</ref>',
    'на двох рядках]]',
    `${words(45)}`,
    '{| class="wikitable"',
    '| клітинка',
    '|',
    '{| class="nested"',
    '| глибше',
    '|}',
    `| ${words(40, 'таблиця')}`,
    '|}',
    `${words(42)}`,
    '<gallery>',
    'Файл:a.jpg|Підпис галереї з багатьма словами',
    '</gallery>',
    '[[Категорія:Приклад]]',
  ].join('\n');
  const r = wiki(text);
  assert.equal(r.sourcedParagraphs, 0);
  assert.deepEqual(r.flagged.map((f) => [f.section, f.words]), [[null, 44], ['Розділ', 45], ['Розділ', 42]]);
});

test('a source template alone on a line still sources the paragraph above', () => {
  const r = wiki(`${words(50)}\n{{sfn|Приклад|2020}}`);
  assert.equal(r.sourcedParagraphs, 1);
});

test('multi-line templates and refs inside a paragraph keep it whole', () => {
  const r = wiki(`${words(20)} {{lang|uk|два\nслова}} ${words(25)}<ref>{{cite web\n| title = Приклад\n\n| url = https://example.com }}</ref>\n${words(5)}`);
  assert.equal(r.totalParagraphs, 1);
  assert.equal(r.sourcedParagraphs, 1);
});

test('visible text strips links, formatting, tags and entities', () => {
  const r = wiki(
    `'''Київ''' — [[столиця|столиця]] [[Україна|України]] на [[Дніпро]]&nbsp;і [https://example.com сайт] [https://example.com] <span>тег</span><br/>A&amp;B ${words(40)}`,
  );
  const { excerpt, words: n } = r.flagged[0];
  assert.ok(excerpt.startsWith('Київ — столиця України на Дніпро і сайт тег A&B слово'), excerpt);
  assert.equal(n, 49);
});

test('a lone dash is not a word', () => {
  assert.equal(wiki(`${words(40)} — –`).flagged.length, 0);
});

test('excerpt is cut at the last space at or before 120 characters', () => {
  // The space at index 120 is the last one allowed.
  const atLimit = `${'а'.repeat(117)} бб ${words(45)}`;
  assert.equal(wiki(atLimit).flagged[0].excerpt, `${'а'.repeat(117)} бб…`);
  const pastLimit = `${'а'.repeat(118)} бб ${words(45)}`;
  assert.equal(wiki(pastLimit).flagged[0].excerpt, `${'а'.repeat(118)}…`);
  const short = `${words(41, 'аб')}`; // 41 * 3 - 1 = 122 chars
  assert.equal(wiki(short).flagged[0].excerpt, `${words(40, 'аб')}…`);
  const fits = wiki(words(41, 'а'));
  assert.equal(fits.flagged[0].excerpt, words(41, 'а'));
  assert.equal(wiki(`${'а'.repeat(200)} ${words(41)}`).flagged[0].excerpt, `${'а'.repeat(120)}…`);
});

test('section names come out as plain text', () => {
  const r = wiki(`== Економіка [[Прикладне|міста]] {{anchor|x}}<ref>в заголовку</ref> ==\n${words(41)}`);
  assert.equal(r.flagged[0].section, 'Економіка міста');
  const m = md(`## **Жирний** розділ ##\n\n${words(41)}`);
  assert.equal(m.flagged[0].section, 'Жирний розділ');
});

test('percent rounds and paragraphs are numbered in reading order', () => {
  const r = wiki([`${words(5)}<ref>x</ref>`, words(5), words(5), '== See also ==', words(5)].join('\n\n'));
  assert.equal(r.totalParagraphs, 3);
  assert.equal(r.sourcedPercent, 33);
});

test('paragraphs lists every counted paragraph with its full text', () => {
  const r = wiki([
    `'''Лід''' ${words(3)}.<ref>x</ref>`,
    '== Розділ ==',
    `${words(5)}{{cn}}`,
    '',
    `${words(41, 'довге')}`,
    '== See also ==',
    words(50),
  ].join('\n'));
  assert.deepEqual(r.paragraphs.map(({ text, excerpt, ...p }) => p), [
    { index: 1, section: null, words: 4, sourced: true, citationNeeded: 0 },
    { index: 2, section: 'Розділ', words: 5, sourced: false, citationNeeded: 1 },
    { index: 3, section: 'Розділ', words: 41, sourced: false, citationNeeded: 0 },
  ]);
  assert.equal(r.paragraphs[0].text, `Лід ${words(3)}.`);
  assert.equal(r.paragraphs[2].text, words(41, 'довге'));
  assert.equal(r.paragraphs[2].excerpt, r.flagged[0].excerpt);
  assert.ok(r.paragraphs[2].excerpt.endsWith('…'));
  assert.deepEqual(Object.keys(r.flagged[0]), ['index', 'section', 'words', 'excerpt', 'citationNeeded']);
  assert.equal(md(`# Заголовок\n\n**Жирний** текст [1]`).paragraphs[0].text, 'Жирний текст');
});

test('text-printing templates keep their text', () => {
  const text = (s) => wiki(s).paragraphs.map((p) => p.text).join(' / ');
  assert.equal(text('a {{lang|fr|Bonjour [[le monde|monde]]}} b'), 'a Bonjour monde b');
  assert.equal(text('a {{Lang|fr|Bonjour|italic=no}} b'), 'a Bonjour b');
  assert.equal(text('a {{lang-fr|Bonjour|italic=no}} b'), 'a Bonjour b');
  assert.equal(text('a {{Lang-uk|Київ|translit}} b'), 'a Київ b');
  assert.equal(text('a {{transl|ru|ALA|Kiev}} b'), 'a Kiev b');
  assert.equal(text('a {{convert|29|km}} b'), 'a 29 km b');
  assert.equal(text('a {{convert|1|to|2|km|mi}} b'), 'a 1 to 2 km b');
  assert.equal(text('a {{cvt|1,200.5|m|ft|abbr=on}} b'), 'a 1,200.5 m b');
  assert.equal(text('a {{convert|3|до|5|км}} b'), 'a 3 до 5 км b');
  assert.equal(text('{{ill|Kyivteploenergo|uk|Київтеплоенерго}} operates'), 'Kyivteploenergo operates');
  assert.equal(text('a {{нп|Ікс|Ігрек|en|Y}} b'), 'a Ігрек b');
  assert.equal(text('a {{Не перекладено|Ікс||en|Y}} b'), 'a Ікс b');
  assert.equal(text('a {{nowrap|{{convert|5|-|7|m}}}} b'), 'a 5 - 7 m b');
  assert.equal(text('a {{nobr|без розриву}} {{small|дрібно}} {{abbr|ЄС|Європейський Союз}} b'), 'a без розриву дрібно ЄС b');
  assert.equal(text('a {{Main|Інша стаття}} {{rp|12}} b'), 'a b');
  // A line of printing templates alone is text, not a hatnote.
  assert.equal(text('{{lang|en|Hello world}}'), 'Hello world');
  assert.equal(wiki(`== Розділ {{lang|en|Name}} ==\n${words(41)}`).flagged[0].section, 'Розділ Name');
  assert.equal(wiki(`${words(39)} {{convert|2|km}}`).flagged[0].words, 41);
});

test('a source template is still not text and still a source', () => {
  const r = wiki(`${words(5)} {{sfn|Автор Книги|2020|с=1}} {{nowrap|{{r|a}}}}`);
  assert.equal(r.paragraphs[0].text, words(5));
  assert.equal(r.sourcedParagraphs, 1);
});

test('a wikilink label may contain brackets', () => {
  assert.equal(wiki('звук [[Неогублений голосний|[ɨ]]] і [[a|b [c] d]]').paragraphs[0].text, 'звук [ɨ] і b [c] d');
});

test('Han, Hiragana and Katakana characters count as one word each', () => {
  const kanjiKana = '東京は日本の首都でありカタカナもありますひらがなとかんじです'; // 30 characters
  assert.equal([...kanjiKana].length, 30);
  const text = `${kanjiKana} ${words(15, 'word')}`;
  assert.equal(wiki(text).paragraphs[0].words, 45);
});

test('an all-Han paragraph is listed past 40 characters', () => {
  assert.equal(wiki('漢'.repeat(40)).flagged.length, 0);
  const listed = wiki('漢'.repeat(41)).flagged;
  assert.equal(listed.length, 1);
  assert.equal(listed[0].words, 41);
});

test('Ukrainian and Hangul text is counted by spaces as before', () => {
  assert.equal(wiki(`${words(20)} Київ, 2024 року — столиця.`).paragraphs[0].words, 24);
  assert.equal(wiki('서울은 한국의 수도이다').paragraphs[0].words, 3);
});

test('an excerpt without spaces is cut at 120 characters', () => {
  const { excerpt } = wiki('漢'.repeat(150)).flagged[0];
  assert.equal(excerpt, `${'漢'.repeat(120)}…`);
});

test('an early space does not shorten an excerpt', () => {
  const text = `東京都庁舎 ${'東'.repeat(150)}`; // the only space is at index 5
  assert.equal(wiki(text).flagged[0].excerpt, `${text.slice(0, 120)}…`);
});
