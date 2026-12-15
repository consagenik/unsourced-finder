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
