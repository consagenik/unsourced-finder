import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze } from '../src/analyze.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = (...args) => spawnSync(process.execPath, ['src/cli.js', ...args], { cwd: root, encoding: 'utf8' });

for (const [file, format] of [
  ['examples/well-sourced.wiki', 'wikitext'],
  ['examples/gaps.wiki', 'wikitext'],
  ['examples/notes.md', 'markdown'],
]) {
  test(`${file}: text output matches the expected report`, () => {
    const r = cli(file);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, readFileSync(join(root, file.replace(/\.\w+$/, '.expected.txt')), 'utf8'));
  });

  test(`${file}: --json equals analyze()`, () => {
    const r = cli(file, '--json');
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), analyze(readFileSync(join(root, file), 'utf8'), { format }));
  });
}

test('--min-words changes the limit', () => {
  const r = cli('examples/gaps.wiki', '--min-words', '3', '--json');
  assert.equal(r.status, 0, r.stderr);
  const json = JSON.parse(r.stdout);
  assert.equal(json.minWords, 3);
  assert.deepEqual(json.flagged.map((f) => f.index), [2, 3, 4, 5]);
});

test('empty file exits 0 and prints the zero report', () => {
  const r = cli('test/fixtures/empty.wiki');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, [
    'empty.wiki (wikitext)',
    'Абзаців: 0',
    'Позначок «потрібне джерело»: 0',
    'Без джерел, понад 40 сл.: 0',
    '',
  ].join('\n'));
});

test('unknown extension falls back to detection', () => {
  assert.equal(JSON.parse(cli('test/fixtures/article.txt', '--json').stdout).format, 'wikitext');
});

for (const [label, args] of [
  ['missing file', ['examples/nope.wiki']],
  ['no file argument', []],
  ['--min-words abc', ['examples/gaps.wiki', '--min-words', 'abc']],
  ['--min-words 0', ['examples/gaps.wiki', '--min-words', '0']],
  ['--min-words 2.5', ['examples/gaps.wiki', '--min-words', '2.5']],
  ['unknown option', ['examples/gaps.wiki', '--nope']],
]) {
  test(`exits 1 on ${label}`, () => {
    const r = cli(...args);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.equal(r.stderr.trim().split('\n').length, 1);
  });
}

test('--lang en prints the English report', () => {
  const r = cli('--lang', 'en', 'examples/gaps.wiki');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, readFileSync(join(root, 'examples/gaps.expected.en.txt'), 'utf8'));
});

test('several files: one report each, a missing one fails at the end', () => {
  const r = cli('examples/gaps.wiki', 'examples/nope.wiki', 'examples/notes.md');
  assert.equal(r.status, 1);
  const expected = (f) => readFileSync(join(root, f), 'utf8');
  assert.equal(r.stdout, `${expected('examples/gaps.expected.txt')}\n${expected('examples/notes.expected.txt')}`);
  assert.equal(r.stderr, 'Не можу прочитати файл: examples/nope.wiki\n');
});

test('several files with --json print an array with file names', () => {
  const r = cli('examples/gaps.wiki', 'examples/notes.md', '--json');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [
    { file: 'examples/gaps.wiki', ...analyze(readFileSync(join(root, 'examples/gaps.wiki'), 'utf8'), { format: 'wikitext' }) },
    { file: 'examples/notes.md', ...analyze(readFileSync(join(root, 'examples/notes.md'), 'utf8'), { format: 'markdown' }) },
  ]);
});

test('- reads stdin with an auto-detected format', () => {
  const input = readFileSync(join(root, 'examples/notes.md'), 'utf8');
  const r = spawnSync(process.execPath, ['src/cli.js', '-'], { cwd: root, encoding: 'utf8', input });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, readFileSync(join(root, 'examples/notes.expected.txt'), 'utf8').replace('notes.md', 'stdin'));
});

test('--help prints usage and exits 0', () => {
  for (const flag of ['--help', '-h']) {
    const r = cli(flag);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /--wiki/);
    assert.equal(r.stderr, '');
  }
  assert.match(cli('--help', '--lang', 'en').stdout, /^Usage:/);
});

for (const [label, args] of [
  ['--lang fr', ['examples/gaps.wiki', '--lang', 'fr']],
  ['--lang en and a missing file', ['examples/nope.wiki', '--lang', 'en']],
]) {
  test(`exits 1 on ${label}`, () => {
    const r = cli(...args);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.equal(r.stderr.trim().split('\n').length, 1);
  });
}

for (const [label, args] of [
  ['--wiki with a file argument', ['--wiki', 'uk', 'Київ', 'examples/gaps.wiki']],
  ['--wiki without a title', ['--wiki', 'uk']],
]) {
  test(`exits 1 on ${label} without fetching`, () => {
    const r = cli(...args);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^Як запускати: .*\n$/);
  });
}
