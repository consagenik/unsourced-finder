// Reads from the Wikipedia API: article wikitext, random titles, title search and suggestions.
// Browser-safe: only fetch, no fs or process.

export class WikipediaError extends Error {
  constructor(code, info) {
    super(info ? `${code}: ${info}` : code);
    this.name = 'WikipediaError';
    this.code = code;
    if (info !== undefined) this.info = info;
  }
}

const isAbort = (e, signal) => e?.name === 'AbortError' || signal?.aborted;

// One API call: the parsed JSON, or a WikipediaError. Abort errors pass through unchanged.
async function call(lang, params, { signal, headers } = {}) {
  if (!/^[a-z][a-z0-9-]{1,15}$/.test(lang)) throw new WikipediaError('notFound');
  const query = new URLSearchParams({ ...params, format: 'json', formatversion: '2', origin: '*' });
  let body;
  let res;
  try {
    res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${query}`, { signal, headers });
    if (res.status === 429) throw new WikipediaError('rateLimited');
    body = await res.text();
  } catch (e) {
    if (e instanceof WikipediaError || isAbort(e, signal)) throw e;
    throw new WikipediaError('network', e?.message);
  }
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    throw new WikipediaError('api', `HTTP ${res.status}`);
  }
  if (data.error) {
    const notFound = data.error.code === 'missingtitle' || data.error.code === 'invalidtitle';
    throw new WikipediaError(notFound ? 'notFound' : 'api', data.error.info);
  }
  return { data, status: res.status };
}

export async function fetchArticle(lang, title, opts) {
  const { data, status } = await call(lang, { action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1' }, opts);
  if (!data.parse) throw new WikipediaError('api', `HTTP ${status}`);
  return { title: data.parse.title, revid: data.parse.revid, wikitext: data.parse.wikitext };
}

// Up to n random article titles (main namespace).
export async function randomTitles(lang, n, opts) {
  const { data, status } = await call(lang, { action: 'query', list: 'random', rnnamespace: '0', rnlimit: String(n) }, opts);
  if (!Array.isArray(data.query?.random)) throw new WikipediaError('api', `HTTP ${status}`);
  return data.query.random.map((r) => r.title);
}

// Up to 8 article titles that start with the prefix.
export async function searchTitles(lang, prefix, opts) {
  const { data } = await call(lang, { action: 'opensearch', search: prefix, namespace: '0', limit: '8' }, opts);
  return Array.isArray(data[1]) ? data[1] : [];
}

// Up to 3 titles for a query that found no article: the search suggestion first, then the top hits.
// The suggestion comes in lower case; Wikipedia titles start with a capital letter.
export async function suggestTitles(lang, query, opts) {
  const { data } = await call(lang, { action: 'query', list: 'search', srsearch: query, srlimit: '3', srinfo: 'suggestion' }, opts);
  const suggestion = data.query?.searchinfo?.suggestion;
  const titles = [suggestion && suggestion.charAt(0).toUpperCase() + suggestion.slice(1), ...(data.query?.search ?? []).map((s) => s.title)];
  const seen = new Set();
  return titles.filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())).slice(0, 3);
}
