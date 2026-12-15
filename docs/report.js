// Pure helpers for the web page's report: no DOM, so node tests can import them.

export const DEFAULT_MIN_WORDS = 40;

// A positive whole number from a URL parameter or a form field, else null.
export function parseMinWords(value) {
  const v = String(value ?? '').trim();
  return /^\d+$/.test(v) && Number(v) > 0 ? Number(v) : null;
}

// The page's own query string for a Wikipedia report; min only when it is not the default.
export function reportQuery(lang, title, minWords) {
  const min = minWords === DEFAULT_MIN_WORDS ? '' : `&min=${minWords}`;
  return `?wiki=${encodeURIComponent(lang)}&page=${encodeURIComponent(title)}${min}`;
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
    item: (excerpt, words) => `«${excerpt}» (слів: ${words})`,
  },
  en: {
    header: (title, revid, n) => `Paragraphs without citations over ${n} words in [[${title}]], revision [[Special:PermanentLink/${revid}|${revid}]]. Found with [${REPO} unsourced-finder].`,
    lead: 'lead',
    item: (excerpt, words) => `"${excerpt}" (${words} words)`,
  },
};

// Wikitext for a talk page: Ukrainian on uk.wikipedia, English on every other wiki.
// ponytail: excerpts go in as plain text; one holding ~~~~ or <tag> would render as markup.
export function talkPageText({ lang, title, revid, result }) {
  const s = TALK[lang === 'uk' ? 'uk' : 'en'];
  return [
    s.header(title, revid, result.minWords),
    ...result.flagged.map((f) => {
      const link = f.section === null ? `[[${title}|${s.lead}]]` : `[[${title}#${f.section}|${f.section}]]`;
      return `* ${link}: ${s.item(f.excerpt, f.words)}`;
    }),
  ].join('\n');
}
