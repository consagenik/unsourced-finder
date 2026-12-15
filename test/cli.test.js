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
