#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { parseArgs } from 'node:util';
import { analyze } from './analyze.js';

const FORMATS = { '.wiki': 'wikitext', '.wikitext': 'wikitext', '.md': 'markdown', '.markdown': 'markdown' };

const STRINGS = {
  uk: {
    usage: 'Як запускати: node src/cli.js <файл>... [--min-words N] [--json] [--lang uk|en] або node src/cli.js --wiki <мова> <назва>. Довідка: --help',
    help: `Як запускати:
  node src/cli.js <файл>... [параметри]
  node src/cli.js --wiki <мова> <назва статті> [параметри]

Можна передати кілька файлів, звіт буде для кожного. Дефіс «-» замість файлу читає текст зі стандартного вводу.

Параметри:
  --min-words N          показувати абзаци без джерел, де більше ніж N слів (типово 40)
  --json                 вивести результат у JSON
  --lang uk|en           мова звіту (типово uk)
  --wiki <мова> <назва>  взяти статтю з Вікіпедії, наприклад --wiki uk Київ; назву з пробілами беріть у лапки
  -h, --help             показати цю довідку`,
    minWords: '--min-words: потрібне ціле число, більше за нуль',
    unreadable: (file) => `Не можу прочитати файл: ${file}`,
    paragraphs: (r) => `Абзаців: ${r.totalParagraphs}, із джерелами: ${r.sourcedParagraphs} (${r.sourcedPercent}%)`,
    noParagraphs: 'Абзаців: 0',
    citationNeeded: (n) => `Позначок «потрібне джерело»: ${n}`,
    flagged: (r) => `Без джерел, понад ${r.minWords} сл.: ${r.flagged.length}`,
    item: (f) => `  #${f.index} · ${f.section ?? 'вступ'} · слів: ${f.words} · ${f.excerpt}`,
  },
  en: {
    usage: 'Usage: node src/cli.js <file>... [--min-words N] [--json] [--lang uk|en] or node src/cli.js --wiki <lang> <title>. Help: --help',
    help: `Usage:
  node src/cli.js <file>... [options]
  node src/cli.js --wiki <lang> <title> [options]

Give several files to get a report for each one. Use - in place of a file to read the text from standard input.

Options:
  --min-words N          list paragraphs without citations that have more than N words (default 40)
  --json                 print the result as JSON
  --lang uk|en           report language (default uk)
  --wiki <lang> <title>  fetch the article from Wikipedia, e.g. --wiki en Kyiv; put a title with spaces in quotes
  -h, --help             show this help`,
    minWords: '--min-words: needs a whole number greater than zero',
    unreadable: (file) => `Can't read the file: ${file}`,
    paragraphs: (r) => `Paragraphs: ${r.totalParagraphs}, with citations: ${r.sourcedParagraphs} (${r.sourcedPercent}%)`,
    noParagraphs: 'Paragraphs: 0',
    citationNeeded: (n) => `Citation needed tags: ${n}`,
    flagged: (r) => `No citation, over ${r.minWords} words: ${r.flagged.length}`,
    item: (f) => `  #${f.index} · ${f.section ?? 'lead'} · words: ${f.words} · ${f.excerpt}`,
  },
};

function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        'min-words': { type: 'string' },
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        lang: { type: 'string' },
      },
    });
  } catch {
    return fail(STRINGS.uk.usage);
  }
  const t = STRINGS[args.values.lang ?? 'uk'];
  if (!t) return fail(STRINGS.uk.usage);
  if (args.values.help) {
    console.log(t.help);
    return 0;
  }
  const files = args.positionals;
  if (!files.length) return fail(t.usage);

  let minWords = 40;
  const raw = args.values['min-words'];
  if (raw !== undefined) {
    if (!/^\d+$/.test(raw) || Number(raw) < 1) return fail(t.minWords);
    minWords = Number(raw);
  }

  let failed = false;
  const results = [];
  for (const file of files) {
    let text;
    try {
      text = readFileSync(file === '-' ? 0 : file, 'utf8');
    } catch {
      fail(t.unreadable(file));
      failed = true;
      continue;
    }
    const name = file === '-' ? 'stdin' : file;
    const r = analyze(text, { format: FORMATS[extname(name).toLowerCase()], minWords });
    if (args.values.json) results.push(files.length > 1 ? { file: name, ...r } : r);
    else {
      if (results.length) console.log('');
      results.push(r);
      console.log(report(t, `${basename(name)} (${r.format})`, r));
    }
  }
  if (args.values.json && results.length) {
    console.log(JSON.stringify(files.length > 1 ? results : results[0], null, 2));
  }
  return failed ? 1 : 0;
}

function report(t, title, r) {
  return [
    title,
    r.totalParagraphs ? t.paragraphs(r) : t.noParagraphs,
    t.citationNeeded(r.citationNeeded),
    t.flagged(r),
    ...r.flagged.map(t.item),
  ].join('\n');
}

function fail(message) {
  console.error(message);
  return 1;
}

process.exitCode = main();
