// Fetches an article's wikitext from the Wikipedia API.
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

export async function fetchArticle(lang, title, { signal, headers } = {}) {
  if (!/^[a-z][a-z0-9-]{1,15}$/.test(lang)) throw new WikipediaError('notFound');
  const query = new URLSearchParams({
    action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1', format: 'json', formatversion: '2', origin: '*',
  });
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
  if (!data.parse) throw new WikipediaError('api', `HTTP ${res.status}`);
  return { title: data.parse.title, revid: data.parse.revid, wikitext: data.parse.wikitext };
}
