// Finds paragraphs without citations in Wikipedia wikitext or Markdown.
// Pure: no fs, process or network, so the browser page can import it too.

const SERVICE = new Set([
  'Примітки', 'Виноски', 'Джерела', 'Посилання', 'Зовнішні посилання', 'Література',
  'Додаткова література', 'Бібліографія', 'Джерела та література', 'Література та джерела',
  'Див. також', 'Дивіться також', 'References', 'Notes', 'Footnotes', 'Citations', 'Sources',
  'Bibliography', 'Further reading', 'External links', 'See also', 'Notes and references',
  'Works cited',
].map((s) => s.toLowerCase()));

// Template names, first letter lowercased (MediaWiki ignores its case).
const SOURCE_TEMPLATES = new Set(['sfn', 'sfnp', 'sfnm', 'harv', 'harvnb', 'harvp', 'r']);
const CN_TEMPLATES = new Set(['citation needed', 'cn', 'fact', 'джерело?', 'потрібне джерело']);
// Templates that print one of their positional parameters as text.
const PRINT_FIRST = new Set(['ill', 'nowrap', 'nobr', 'small', 'abbr']);
const PRINT_LAST = new Set(['lang', 'transl']);
const PRINT_SECOND_OR_FIRST = new Set(['нп', 'не перекладено']);
const CONVERT = new Set(['convert', 'cvt']);
const RANGE_WORDS = new Set(['to', 'and', 'or', 'by', 'x', '-', '–', 'до', 'і']);
const FILE_LINK = /^\s*(?:file|image|файл|зображення|category|категорія)\s*:/iu;
const ENTITIES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '–', mdash: '—',
  minus: '−', thinsp: ' ', ensp: ' ', emsp: ' ', hellip: '…', laquo: '«', raquo: '»',
};

export function analyze(text, { format, minWords = 40 } = {}) {
  format ??= detectFormat(text);
  const wiki = format === 'wikitext';
  const lines = (wiki ? cleanWikitext(text) : text.replace(/\r\n?/g, '\n')).split('\n');
  const listLine = wiki ? /^[*#:;]/ : /^\s*(?:[-*+]|\d+\.)(?:\s|$)|^\[\^[^\]]+\]:/;
  const visible = wiki ? visibleWikitext : visibleMarkdown;

  const blocks = [];
  let section = null;
  let skipLevel = null;
  let run = [];
  const flush = () => {
    if (run.length && skipLevel === null) blocks.push({ section, raw: run.join('\n') });
    run = [];
  };
  for (const line of lines) {
    const heading = wiki ? wikiHeading(line) : markdownHeading(line);
    if (heading) {
      flush();
      section = collapse(visible(heading.text));
      if (skipLevel !== null && heading.level <= skipLevel) skipLevel = null;
      if (skipLevel === null && SERVICE.has(section.toLowerCase())) skipLevel = heading.level;
    } else if (!line.trim() || listLine.test(line)) {
      flush();
    } else {
      run.push(line);
    }
  }
  flush();

  let total = 0;
  let sourced = 0;
  let citationNeeded = 0;
  const flagged = [];
  const paragraphs = [];
  for (const { section, raw } of blocks) {
    const text = collapse(visible(raw));
    const words = countWords(text);
    if (!words) continue;
    total++;
    const { hasSource, markers } = wiki ? wikiCitations(raw) : markdownCitations(raw);
    citationNeeded += markers;
    const short = excerpt(text);
    paragraphs.push({ index: total, section, words, sourced: hasSource, citationNeeded: markers, excerpt: short, text });
    if (hasSource) sourced++;
    else if (words > minWords) {
      flagged.push({ index: total, section, words, excerpt: short, citationNeeded: markers });
    }
  }

  return {
    format,
    minWords,
    totalParagraphs: total,
    sourcedParagraphs: sourced,
    sourcedPercent: total ? Math.round((sourced / total) * 100) : null,
    citationNeeded,
    flagged,
    paragraphs,
  };
}

function detectFormat(text) {
  return /^=+[^=].*=+\s*$/m.test(text) || /<ref|\{\{|\[\[/.test(text) ? 'wikitext' : 'markdown';
}

// ---------- wikitext cleanup ----------

function cleanWikitext(text) {
  text = text
    .replace(/\r\n?/g, '\n')
    // A comment alone on its line(s) goes with its newline, as MediaWiki does.
    .replace(/^[ \t]*<!--(?:(?!-->)[\s\S])*-->[ \t]*\n/gm, '')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  text = dropTables(text)
    .replace(/<gallery\b[^>]*>[\s\S]*?<\/gallery\s*>/gi, '')
    .replace(/__\p{Lu}+__/gu, '');
  return flattenSpans(text)
    .split('\n')
    .map(dropTemplateOnlyLine)
    .join('\n');
}

// Removes {| ... |} tables (nesting-aware) and leaves a blank line in their place.
// An unclosed table is kept as is.
function dropTables(text) {
  const out = [];
  let open = null;
  let depth = 0;
  for (const line of text.split('\n')) {
    const t = line.replace(/^[\s:]*/, '');
    if (t.startsWith('{|')) depth++;
    if (!depth) {
      out.push(line);
      continue;
    }
    (open ??= []).push(line);
    if (t.startsWith('|}') && --depth === 0) {
      out.push('');
      open = null;
    }
  }
  return out.concat(open ?? []).join('\n');
}

// Makes every top-level template, link and <ref> fit on one line so the text can be split
// into lines; drops [[File:...]] and [[Category:...]] links outright.
function flattenSpans(text) {
  const re = /\{\{|\[\[|<ref[\s>/]/gi;
  let out = '';
  let pos = 0;
  let m;
  while ((m = re.exec(text))) {
    const at = m.index;
    const end = m[0] === '{{' ? matchPair(text, at, '{{', '}}')
      : m[0] === '[[' ? matchPair(text, at, '[[', ']]')
        : refEnd(text, at);
    if (end === -1) {
      re.lastIndex = at + 2;
      continue;
    }
    const span = text.slice(at, end);
    const isFile = m[0] === '[[' && FILE_LINK.test(span.slice(2));
    out += text.slice(pos, at) + (isFile ? '' : span.replace(/\n/g, ' '));
    pos = re.lastIndex = end;
  }
  return out + text.slice(pos);
}

// A line holding only templates (infobox, hatnote, short description) is blanked,
// unless one of them is a source, a citation-needed marker or prints text.
function dropTemplateOnlyLine(line) {
  const spans = templates(line);
  if (!spans.length || cut(line, spans).trim()) return line;
  return spans.some((t) => SOURCE_TEMPLATES.has(t.name) || CN_TEMPLATES.has(t.name))
    || printTemplates(line).trim() ? line : '';
}

// End index (exclusive) of the balanced pair opening at i, or -1.
// ponytail: an unmatched opener scans to the end, quadratic only on pathological input.
function matchPair(s, i, open, close) {
  let depth = 0;
  for (let j = i; j < s.length - 1;) {
    if (s.startsWith(open, j)) {
      depth++;
      j += 2;
    } else if (s.startsWith(close, j)) {
      j += 2;
      if (--depth === 0) return j;
    } else j++;
  }
  return -1;
}

function refEnd(s, i) {
  const close = s.indexOf('>', i);
  if (close === -1) return -1;
  if (s[close - 1] === '/') return close + 1;
  const re = /<\/ref\s*>/gi;
  re.lastIndex = close;
  const m = re.exec(s);
  return m ? m.index + m[0].length : -1;
}

// Top-level {{...}} spans with normalized names.
function templates(s) {
  const out = [];
  for (let i = s.indexOf('{{'); i !== -1;) {
    const end = matchPair(s, i, '{{', '}}');
    if (end === -1) {
      i = s.indexOf('{{', i + 2);
      continue;
    }
    const name = s.slice(i + 2, end - 2).split('|')[0].replace(/[_\s]+/g, ' ').trim();
    out.push({ start: i, end, name: name.charAt(0).toLowerCase() + name.slice(1) });
    i = s.indexOf('{{', end);
  }
  return out;
}

// Replaces every top-level template with the text it prints (nested ones included),
// or with nothing.
function printTemplates(s) {
  let out = '';
  let pos = 0;
  for (const t of templates(s)) {
    out += s.slice(pos, t.start) + printTemplates(printed(t.name, params(s.slice(t.start + 2, t.end - 2))));
    pos = t.end;
  }
  return out + s.slice(pos);
}

function printed(name, positional) {
  const [first = '', second = ''] = positional;
  if (PRINT_FIRST.has(name) || name.startsWith('lang-')) return first;
  if (PRINT_LAST.has(name)) return positional.at(-1) ?? '';
  if (PRINT_SECOND_OR_FIRST.has(name)) return second.trim() ? second : first;
  if (CONVERT.has(name)) {
    const out = [];
    for (const p of positional.map((v) => v.trim())) {
      out.push(p);
      if (!/^[-+−]?[\d.,]+$/.test(p) && !RANGE_WORDS.has(p)) break;
    }
    return out.join(' ');
  }
  return '';
}

// Positional parameters of a template's inner text: split on top-level `|`
// (nested {{ }} and [[ ]] keep theirs), skipping the name and `name=value` ones.
function params(inner) {
  const parts = [];
  let depth = 0;
  let start = 0;
  let named = false;
  for (let i = 0; i <= inner.length; i++) {
    const two = inner.slice(i, i + 2);
    if (two === '{{' || two === '[[') {
      depth++;
      i++;
    } else if ((two === '}}' || two === ']]') && depth) {
      depth--;
      i++;
    } else if (!depth && inner[i] === '=') named = true;
    else if (!depth && (inner[i] === '|' || i === inner.length)) {
      parts.push(named ? null : inner.slice(start, i));
      start = i + 1;
      named = false;
    }
  }
  return parts.slice(1).filter((p) => p !== null);
}

function cut(s, spans) {
  let out = '';
  let pos = 0;
  for (const { start, end } of spans) {
    out += s.slice(pos, start);
    pos = end;
  }
  return out + s.slice(pos);
}

const dropRefs = (s) => s
  .replace(/<ref\b[^>]*\/\s*>/gi, '')
  .replace(/<ref\b[^>]*>[\s\S]*?<\/ref\s*>/gi, '');

function wikiHeading(line) {
  const m = line.match(/^(=+)(.+?)(=+)\s*$/);
  if (!m || !/[^=]/.test(m[2])) return null;
  return { level: Math.min(m[1].length, m[3].length), text: m[2] };
}

function wikiCitations(raw) {
  const names = templates(dropRefs(raw)).map((t) => t.name);
  const withoutTemplates = cut(raw, templates(raw));
  return {
    hasSource: /<ref\b[^>]*\/\s*>|<ref\b[^>]*>[\s\S]*?<\/ref\s*>/i.test(withoutTemplates)
      || names.some((n) => SOURCE_TEMPLATES.has(n)),
    markers: names.filter((n) => CN_TEMPLATES.has(n)).length,
  };
}

function visibleWikitext(s) {
  s = dropRefs(s);
  return decodeEntities(printTemplates(s)
    .replace(/\[\[([^[\]|]*)(?:\|((?:[^[\]]|\[[^[\]]*\])*))?\]\]/g, (_, target, label) => (label ?? target).replace(/^:/, ''))
    .replace(/\[(?:https?:)?\/\/[^\s\]]+(?:\s+([^\]]*))?\]/gi, (_, label) => label ?? '')
    .replace(/'{2,}/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ''));
}

function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
    const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
  });
}

// ---------- markdown ----------

function markdownHeading(line) {
  const m = line.match(/^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/);
  return m && { level: m[1].length, text: m[2] ?? '' };
}

function markdownCitations(raw) {
  return { hasSource: /(?<!\])\[\d+\](?!\()|\[\^[^\]\s]+\]/.test(raw), markers: 0 };
}

function visibleMarkdown(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[(?!\^|\d+\])([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/\[\^[^\]\s]+\]|\[\d+\]/g, '')
    .replace(/[*_`]/g, '');
}

// ---------- shared ----------

const collapse = (s) => s.replace(/\s+/g, ' ').trim();

// Han, Hiragana and Katakana are written without spaces, so each of their characters is one
// word (as Word counts East Asian text); the rest is counted between spaces.
const EAST_ASIAN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
function countWords(text) {
  const eastAsian = text.match(EAST_ASIAN)?.length ?? 0;
  return eastAsian + text.replace(EAST_ASIAN, ' ').split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

// Cut at the last space up to 120 characters; a space before 80 would leave too little of
// text written without spaces (Japanese, Chinese), so then cut at 120.
function excerpt(text) {
  if (text.length <= 120) return text;
  const space = text.lastIndexOf(' ', 120);
  return `${text.slice(0, space >= 80 ? space : 120)}…`;
}
