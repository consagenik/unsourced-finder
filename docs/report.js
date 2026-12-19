// Pure helpers for the web page's report: no DOM, so node tests can import them.

export const DEFAULT_MIN_WORDS = 40;

// A positive whole number from a URL parameter or a form field, else null.
export function parseMinWords(value) {
  const v = String(value ?? '').trim();
  return /^\d+$/.test(v) && Number(v) > 0 ? Number(v) : null;
}

// The page's own query string for a Wikipedia report; min only when it is not the default,
// view only for the full view, ui when given.
export function reportQuery(lang, title, minWords, ui, view) {
  const min = minWords === DEFAULT_MIN_WORDS ? '' : `&min=${minWords}`;
  return `?wiki=${encodeURIComponent(lang)}&page=${encodeURIComponent(title)}${min}${view === 'full' ? '&view=full' : ''}${ui ? `&ui=${ui}` : ''}`;
}

// The query string with ui set, the other parameters kept as they are written.
export function withUi(search, ui) {
  const rest = search.replace(/^\?/, '').split('&').filter((p) => p && !p.startsWith('ui='));
  return `?${[...rest, `ui=${ui}`].join('&')}`;
}

// The UI language: the ui parameter, else the stored choice, else the browser's languages.
export function pickUi({ param, stored, languages = [] }) {
  for (const value of [param, stored]) if (value === 'uk' || value === 'en') return value;
  return languages.some((l) => /^uk(?:-|$)/i.test(l)) ? 'uk' : 'en';
}

// One letter per paragraph, in article order, for the examples band: s has a citation,
// l is long (over minWords) without one, x is short without one.
export function paragraphMap(paragraphs, minWords) {
  return paragraphs.map((p) => (p.sourced ? 's' : p.words > minWords ? 'l' : 'x')).join('');
}

// The wiki a title's letters point to: one script gives its wiki, any kana gives ja,
// Han alone gives zh; mixed scripts or no letters give null.
const SCRIPT_WIKIS = [
  ['Cyrillic', 'uk'], ['Latin', 'en'], ['Han', 'zh'], ['Hangul', 'ko'], ['Greek', 'el'], ['Arabic', 'ar'],
  ['Hebrew', 'he'], ['Georgian', 'ka'], ['Armenian', 'hy'], ['Thai', 'th'], ['Devanagari', 'hi'],
].map(([script, wiki]) => [new RegExp(`\\p{Script=${script}}`, 'u'), wiki]);
export function scriptWiki(title) {
  const text = String(title ?? '');
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 'ja';
  const wikis = new Set((text.match(/\p{L}/gu) ?? []).map((ch) => SCRIPT_WIKIS.find(([re]) => re.test(ch))?.[1] ?? '?'));
  const [only] = wikis;
  return wikis.size === 1 && only !== '?' ? only : null;
}

// The wikis to look a title up in, best first, without repeats: the script's guess (Han alone
// also tries ja, as Japanese titles can be written without kana), the UI language's wiki, en.
export function guessWikis(title, ui) {
  const guess = scriptWiki(title);
  return [...new Set([guess, guess === 'zh' ? 'ja' : null, ui, 'en'].filter(Boolean))];
}

// Loads a title from each wiki in turn, at most three, and returns the first found as
// { lang, article }. Only notFound moves on to the next wiki; any other failure (network, rate
// limit) is thrown at once. Nothing found throws notFound with the wikis tried.
export async function findArticle(langs, load) {
  const tried = [];
  for (const lang of langs.slice(0, 3)) {
    tried.push(lang);
    try {
      return { lang, article: await load(lang) };
    } catch (e) {
      if (e?.code !== 'notFound') throw e;
    }
  }
  throw Object.assign(new Error('notFound'), { code: 'notFound', tried });
}

// A Wikipedia language code as it appears in the address (be, zh-yue), or null.
export function wikiCode(value) {
  const code = String(value ?? '').trim().toLowerCase();
  return /^[a-z][a-z0-9-]{1,15}$/.test(code) ? code : null;
}

// A file's format from its extension, as the CLI maps it; undefined means detect from the text.
const FORMATS = { wiki: 'wikitext', wikitext: 'wikitext', md: 'markdown', markdown: 'markdown' };
export function formatFromName(name) {
  return FORMATS[name.match(/\.([^.]+)$/)?.[1].toLowerCase()];
}

// Consecutive paragraphs of one section form a group, in article order.
export function groupBySection(paragraphs) {
  const groups = [];
  for (const p of paragraphs) {
    const last = groups.at(-1);
    if (last && last.section === p.section) last.items.push(p);
    else groups.push({ section: p.section, items: [p] });
  }
  return groups;
}

const REPO = 'https://github.com/consagenik/unsourced-finder';
const TALK = {
  uk: {
    header: (title, revid, n) => `Абзаци без джерел понад ${n} сл. у статті [[${title}]], версія [[Special:PermanentLink/${revid}|${revid}]]. Знайдено за допомогою [${REPO} unsourced-finder].`,
    lead: 'вступ',
    item: (text, words) => `«<nowiki>${text}</nowiki>» (слів: ${words})`,
  },
  en: {
    header: (title, revid, n) => `Paragraphs without citations over ${n} words in [[${title}]], revision [[Special:PermanentLink/${revid}|${revid}]]. Found with [${REPO} unsourced-finder].`,
    lead: 'lead',
    item: (text, words) => `"<nowiki>${text}</nowiki>" (${words} words)`,
  },
};

// Wikitext for a talk page: Ukrainian on uk.wikipedia, English on every other wiki. Each listed
// paragraph is quoted in full, from result.paragraphs.
export function talkPageText({ lang, title, revid, result }) {
  const s = TALK[lang === 'uk' ? 'uk' : 'en'];
  const texts = new Map(result.paragraphs.map((p) => [p.index, p.text]));
  return [
    s.header(title, revid, result.minWords),
    ...result.flagged.map((f) => {
      const link = f.section === null ? `[[${title}|${s.lead}]]` : `[[${title}#${f.section}|${f.section}]]`;
      return `* ${link}: ${s.item(texts.get(f.index), f.words)}`;
    }),
  ].join('\n');
}
