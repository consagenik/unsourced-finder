#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { parseArgs } from 'node:util';
import { analyze } from './analyze.js';

const USAGE = 'Як запускати: node src/cli.js <файл> [--min-words N] [--json]';
const FORMATS = { '.wiki': 'wikitext', '.wikitext': 'wikitext', '.md': 'markdown', '.markdown': 'markdown' };

function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: { 'min-words': { type: 'string' }, json: { type: 'boolean' } },
    });
  } catch {
    return fail(USAGE);
  }
  const [file] = args.positionals;
  if (!file) return fail(USAGE);

  let minWords = 40;
  const raw = args.values['min-words'];
  if (raw !== undefined) {
    if (!/^\d+$/.test(raw) || Number(raw) < 1) return fail('--min-words: потрібне ціле число, більше за нуль');
    minWords = Number(raw);
  }

  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    return fail(`Не можу прочитати файл: ${file}`);
  }

  const r = analyze(text, { format: FORMATS[extname(file).toLowerCase()], minWords });
  if (args.values.json) {
    console.log(JSON.stringify(r, null, 2));
    return 0;
  }
  console.log([
    `${basename(file)} (${r.format})`,
    r.totalParagraphs
      ? `Абзаців: ${r.totalParagraphs}, із джерелами: ${r.sourcedParagraphs} (${r.sourcedPercent}%)`
      : 'Абзаців: 0',
    `Позначок «потрібне джерело»: ${r.citationNeeded}`,
    `Без джерел, понад ${r.minWords} сл.: ${r.flagged.length}`,
    ...r.flagged.map((f) => `  #${f.index} · ${f.section ?? 'вступ'} · слів: ${f.words} · ${f.excerpt}`),
  ].join('\n'));
  return 0;
}

function fail(message) {
  console.error(message);
  return 1;
}

process.exitCode = main();
