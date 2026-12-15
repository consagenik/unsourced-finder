import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { fetchArticle, WikipediaError } from '../src/wikipedia.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const stub = (fn) => {
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url: new URL(url), opts });
    return fn();
  };
  return calls;
};
const rejectsWith = (promise, code) => assert.rejects(promise, (e) => e instanceof WikipediaError && e.code === code);

test('returns the resolved title, revid and wikitext', async () => {
  const calls = stub(() => json({ parse: { title: 'Kyiv', revid: 42, wikitext: "'''Kyiv''' is" } }));
  const headers = { 'User-Agent': 'test' };
  assert.deepEqual(await fetchArticle('en', 'Kiev', { headers }), { title: 'Kyiv', revid: 42, wikitext: "'''Kyiv''' is" });
  const { url, opts } = calls[0];
  assert.equal(url.origin + url.pathname, 'https://en.wikipedia.org/w/api.php');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    action: 'parse', page: 'Kiev', prop: 'wikitext|revid', redirects: '1', format: 'json', formatversion: '2', origin: '*',
  });
  assert.equal(opts.headers, headers);
});

test('a missing or invalid title is notFound', async () => {
  stub(() => json({ error: { code: 'missingtitle', info: "The page you specified doesn't exist." } }));
  await rejectsWith(fetchArticle('uk', 'NoSuchPage'), 'notFound');
  stub(() => json({ error: { code: 'invalidtitle', info: 'Bad title' } }));
  await rejectsWith(fetchArticle('uk', '[['), 'notFound');
  const calls = stub(() => json({}));
  await rejectsWith(fetchArticle('en.evil.com/x?', 'Kyiv'), 'notFound');
  await rejectsWith(fetchArticle('E', 'Kyiv'), 'notFound');
  assert.equal(calls.length, 0);
});

test('HTTP 429 is rateLimited', async () => {
  stub(() => new Response('Too many requests', { status: 429 }));
  await rejectsWith(fetchArticle('en', 'Kyiv'), 'rateLimited');
});

test('a rejected fetch is network', async () => {
  stub(() => Promise.reject(new TypeError('fetch failed')));
  await rejectsWith(fetchArticle('en', 'Kyiv'), 'network');
});

test('other API errors are api with info attached', async () => {
  stub(() => json({ error: { code: 'maxlag', info: 'Waiting for a database server' } }));
  await assert.rejects(fetchArticle('en', 'Kyiv'), (e) => e.code === 'api' && e.info === 'Waiting for a database server');
  stub(() => new Response('<html>Bad gateway</html>', { status: 502 }));
  await rejectsWith(fetchArticle('en', 'Kyiv'), 'api');
});

test('an abort passes through unchanged', async () => {
  const controller = new AbortController();
  const reason = new DOMException('The operation was aborted.', 'AbortError');
  globalThis.fetch = async (url, { signal }) => {
    controller.abort(reason);
    throw signal.reason;
  };
  await assert.rejects(fetchArticle('en', 'Kyiv', { signal: controller.signal }), (e) => e === reason);
});

import { randomTitles, searchTitles, suggestTitles } from '../src/wikipedia.js';

const helpers = [
  ['randomTitles', () => randomTitles('uk', 5), { query: { random: [{ title: 'А' }, { title: 'Б' }] } }, ['А', 'Б'],
    { action: 'query', list: 'random', rnnamespace: '0', rnlimit: '5' }, { query: { random: [] } }, []],
  ['searchTitles', () => searchTitles('uk', 'Київсь'), ['Київсь', ['Київська область', 'Київська Русь'], [], []], ['Київська область', 'Київська Русь'],
    { action: 'opensearch', search: 'Київсь', namespace: '0', limit: '8' }, ['Київсь', [], [], []], []],
  ['suggestTitles', () => suggestTitles('uk', 'Кийв'),
    { query: { searchinfo: { suggestion: 'київ' }, search: [{ title: 'Київ' }, { title: 'Київська Русь' }, { title: 'Київщина' }] } },
    ['київ', 'Київська Русь', 'Київщина'],
    { action: 'query', list: 'search', srsearch: 'Кийв', srlimit: '3', srinfo: 'suggestion' }, { query: { search: [] } }, []],
];

for (const [name, run, body, expected, params, emptyBody, emptyExpected] of helpers) {
  test(`${name}: request, result, empty result`, async () => {
    const calls = stub(() => json(body));
    assert.deepEqual(await run(), expected);
    const { url } = calls[0];
    assert.equal(url.origin + url.pathname, 'https://uk.wikipedia.org/w/api.php');
    assert.deepEqual(Object.fromEntries(url.searchParams), { ...params, format: 'json', formatversion: '2', origin: '*' });
    stub(() => json(emptyBody));
    assert.deepEqual(await run(), emptyExpected);
  });

  test(`${name}: 429, rejected fetch, abort`, async () => {
    stub(() => new Response('', { status: 429 }));
    await rejectsWith(run(), 'rateLimited');
    stub(() => Promise.reject(new TypeError('fetch failed')));
    await rejectsWith(run(), 'network');
    const reason = new DOMException('The operation was aborted.', 'AbortError');
    globalThis.fetch = async () => {
      throw reason;
    };
    await assert.rejects(run(), (e) => e === reason);
  });
}

test('helpers pass headers and signal, and check the language code', async () => {
  const calls = stub(() => json(['x', ['A'], [], []]));
  const headers = { 'Api-User-Agent': 'test' };
  const { signal } = new AbortController();
  await searchTitles('en', 'A', { headers, signal });
  assert.equal(calls[0].opts.headers, headers);
  assert.equal(calls[0].opts.signal, signal);
  await rejectsWith(randomTitles('en.evil.com/x?', 5), 'notFound');
  assert.equal(calls.length, 1);
});

test('suggestTitles drops a suggestion that repeats a hit', async () => {
  stub(() => json({ query: { searchinfo: { suggestion: 'Kyiv' }, search: [{ title: 'Kyiv' }, { title: 'Kyiv Oblast' }] } }));
  assert.deepEqual(await suggestTitles('en', 'Kyiw'), ['Kyiv', 'Kyiv Oblast']);
});
