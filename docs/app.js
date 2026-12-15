import { analyze } from '../src/analyze.js';
import { fetchArticle, WikipediaError } from '../src/wikipedia.js';

const STRINGS = {
  uk: {
    pageTitle: 'Абзаци без джерел у статтях Вікіпедії',
    metaDescription: 'Показує, які абзаци статті у Вікіпедії не мають жодної примітки, щоб рецензент знав, що перевіряти першим.',
    heading: 'Абзаци без джерел',
    intro: 'Введіть назву статті або вставте посилання на неї. Сторінка покаже довгі абзаци без жодної примітки, і рецензент одразу побачить, з чого почати перевірку.',
    toggle: 'English',
    modeLegend: 'Що перевіряємо',
    modeWiki: 'Статтю з Вікіпедії',
    modePaste: 'Власний текст',
    pageLabel: 'Назва статті або посилання',
    pageHint: 'Наприклад: Київ або https://uk.wikipedia.org/wiki/Київ',
    langLabel: 'Мова Вікіпедії',
    submit: 'Перевірити',
    random: 'Випадкова стаття',
    textLabel: 'Текст статті',
    textHint: 'Вікірозмітка або Markdown, формат визначиться сам.',
    submitText: 'Перевірити текст',
    loading: (title) => `Завантажую «${title}»…`,
    loadingRandom: 'Шукаю випадкову статтю…',
    done: (title) => `Звіт для «${title}» готовий.`,
    doneText: 'Звіт для вставленого тексту готовий.',
    errorPrefix: 'Помилка:',
    notFound: (title, host) => `На ${host} немає статті «${title}». Перевірте назву й мову.`,
    network: (host) => `Не вдалося зв'язатися з ${host}. Перевірте з'єднання з інтернетом і спробуйте ще раз.`,
    apiError: (info) => `Вікіпедія відповіла помилкою: ${info}`,
    rateLimited: 'Вікіпедія зараз отримує забагато запитів. Спробуйте ще раз за хвилину.',
    empty: (title) => `У статті «${title}» немає жодного абзацу з текстом, тож рахувати нічого.`,
    emptyText: 'У вставленому тексті немає жодного абзацу, тож рахувати нічого.',
    notWiki: 'Це посилання не веде на статтю Вікіпедії. Текст з іншого сайту можна вставити в режимі «Власний текст».',
    pastedTitle: 'Вставлений текст',
    checked: (date) => `Перевірено ${date}`,
    revision: 'версія',
    percentLabel: 'абзаців мають джерело',
    total: 'Абзаців',
    sourced: 'З джерелами',
    flagged: (n) => `Без джерел, понад ${n} слів`,
    markers: 'Позначок «потрібне джерело»',
    threshold: (n) => `У список потрапляє абзац, де понад ${n} слів і немає жодної примітки.`,
    flaggedHeading: 'Абзаци без джерел',
    lead: 'Вступ',
    words: 'слів',
    itemMarkers: 'позначок «потрібне джерело»',
    open: 'Відкрити у Вікіпедії',
    none: (n) => `Абзаців понад ${n} слів без джерел немає.`,
  },
  en: {
    pageTitle: 'Paragraphs without citations in Wikipedia articles',
    metaDescription: 'Shows which paragraphs of a Wikipedia article have no footnote, so a reviewer knows what to check first.',
    heading: 'Paragraphs without citations',
    intro: 'Enter an article title or paste a link to it. The page lists long paragraphs that have no footnote, so a reviewer can see where to start.',
    toggle: 'Українська',
    modeLegend: 'What to check',
    modeWiki: 'A Wikipedia article',
    modePaste: 'Your own text',
    pageLabel: 'Article title or link',
    pageHint: 'For example: Kyiv or https://en.wikipedia.org/wiki/Kyiv',
    langLabel: 'Wikipedia language',
    submit: 'Check',
    random: 'Random article',
    textLabel: 'Article text',
    textHint: 'Wikitext or Markdown, the format is detected automatically.',
    submitText: 'Check text',
    loading: (title) => `Loading "${title}"…`,
    loadingRandom: 'Picking a random article…',
    done: (title) => `The report for "${title}" is ready.`,
    doneText: 'The report for the pasted text is ready.',
    errorPrefix: 'Error:',
    notFound: (title, host) => `There is no article "${title}" on ${host}. Check the title and the language.`,
    network: (host) => `Could not reach ${host}. Check your internet connection and try again.`,
    apiError: (info) => `Wikipedia returned an error: ${info}`,
    rateLimited: 'Wikipedia is getting too many requests right now. Try again in a minute.',
    empty: (title) => `"${title}" has no paragraphs with text, so there is nothing to count.`,
    emptyText: 'The pasted text has no paragraphs, so there is nothing to count.',
    notWiki: 'This link does not lead to a Wikipedia article. To check text from another site, paste it in "Your own text" mode.',
    pastedTitle: 'Pasted text',
    checked: (date) => `Checked ${date}`,
    revision: 'revision',
    percentLabel: 'of paragraphs have a citation',
    total: 'Paragraphs',
    sourced: 'With citations',
    flagged: (n) => `No citation, over ${n} words`,
    markers: 'Citation needed tags',
    threshold: (n) => `A paragraph is listed when it has more than ${n} words and no footnote.`,
    flaggedHeading: 'Paragraphs without citations',
    lead: 'Lead',
    words: 'words',
    itemMarkers: 'citation needed tags',
    open: 'Open in Wikipedia',
    none: (n) => `No paragraph over ${n} words is missing a citation.`,
  },
};

const LANG_CODE = /^[a-z][a-z0-9-]{1,15}$/;
// Outcomes shown without the error styling: the request worked, there is just nothing to count.
const NOTICES = new Set(['empty', 'emptyText']);
const $ = (id) => document.getElementById(id);
const els = {
  toggle: $('ui-toggle'),
  wikiForm: $('wiki-form'),
  page: $('page'),
  lang: $('wiki-lang'),
  random: $('random'),
  pasteForm: $('paste-form'),
  text: $('text'),
  status: $('status'),
  report: $('report'),
};
const buttons = [...document.querySelectorAll('form button')];

const state = { ui: 'uk', message: null, report: null, controller: null };

function t(key, ...args) {
  const value = STRINGS[state.ui][key];
  return typeof value === 'function' ? value(...args) : value;
}

// A failure the page explains with one of the dictionary messages.
class Problem extends Error {
  constructor(key, ...args) {
    super(key);
    this.key = key;
    this.args = args;
  }
}

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) if (value != null) el.setAttribute(name, value);
  el.append(...children.filter((c) => c != null));
  return el;
}

// ---------- input ----------

// Title and wiki language from a title or a Wikipedia URL; null for a non-Wikipedia URL.
function parseInput(value, fallbackLang) {
  const v = value.trim();
  if (!/^(?:https?:\/\/|[\w-]+(?:\.[\w-]+)+\/)/i.test(v)) return { lang: fallbackLang, title: v.replace(/_/g, ' ') };
  try {
    const url = new URL(/^https?:/i.test(v) ? v : `https://${v}`);
    const host = url.hostname.match(/^([a-z][a-z0-9-]*)\.(?:m\.)?wikipedia\.org$/i);
    if (!host || host[1].toLowerCase() === 'www' || !url.pathname.startsWith('/wiki/')) return null;
    const title = decodeURIComponent(url.pathname.slice(6)).replace(/_/g, ' ').trim();
    return title ? { lang: host[1].toLowerCase(), title } : null;
  } catch {
    return null;
  }
}

// ---------- Wikipedia API ----------

const host = (lang) => `${lang}.wikipedia.org`;

async function api(lang, params, signal) {
  const query = new URLSearchParams({ ...params, format: 'json', formatversion: '2', origin: '*' });
  let res;
  try {
    res = await fetch(`https://${host(lang)}/w/api.php?${query}`, { signal });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new Problem('network', host(lang));
  }
  if (!res.ok) throw new Problem('apiError', `HTTP ${res.status}`);
  try {
    return await res.json();
  } catch (e) {
    if (signal.aborted) throw e;
    throw new Problem('apiError', e.message);
  }
}

async function checkArticle(lang, title, signal) {
  state.message = { key: 'loading', args: [title] };
  renderMessage();
  let article;
  try {
    article = await fetchArticle(lang, title, { signal });
  } catch (e) {
    if (!(e instanceof WikipediaError)) throw e;
    throw {
      notFound: () => new Problem('notFound', title, host(lang)),
      network: () => new Problem('network', host(lang)),
      rateLimited: () => new Problem('rateLimited'),
    }[e.code]?.() ?? new Problem('apiError', e.info ?? e.message);
  }
  const resolved = article.title;
  history.replaceState(null, '', `?wiki=${encodeURIComponent(lang)}&page=${encodeURIComponent(resolved)}`);
  els.page.value = resolved;
  const result = analyze(article.wikitext, { format: 'wikitext' });
  if (!result.totalParagraphs) throw new Problem('empty', resolved);
  const report = { lang, title: resolved, revid: article.revid, text: article.wikitext, checkedAt: new Date(), result };
  show(report, { key: 'done', args: [resolved] });
}

async function randomArticle(signal) {
  const lang = els.lang.value;
  state.message = { key: 'loadingRandom', args: [] };
  renderMessage();
  const data = await api(lang, { action: 'query', list: 'random', rnnamespace: '0', rnlimit: '1' }, signal);
  const title = data.query?.random?.[0]?.title;
  if (!title) throw new Problem('apiError', data.error?.info ?? 'list=random');
  els.page.value = title;
  await checkArticle(lang, title, signal);
}

// Runs one request at a time: a new one aborts the previous, so an old response never
// overwrites a newer report.
async function run(task, field) {
  state.controller?.abort();
  const controller = new AbortController();
  state.controller = controller;
  setBusy(true);
  try {
    await task(controller.signal);
  } catch (e) {
    if (controller.signal.aborted) return;
    const problem = e instanceof Problem ? e : new Problem('apiError', e.message);
    state.report = null;
    state.message = { key: problem.key, args: problem.args, error: !NOTICES.has(problem.key) };
    renderReport();
    renderMessage();
    field.focus();
  } finally {
    if (state.controller === controller) setBusy(false);
  }
}

function setBusy(busy) {
  els.report.setAttribute('aria-busy', String(busy));
  for (const b of buttons) b.disabled = busy;
}

function show(report, message) {
  state.report = report;
  state.message = message;
  renderMessage();
  renderReport();
  $('report-heading').focus();
}

// ---------- rendering ----------

function applyStrings() {
  document.documentElement.lang = state.ui;
  document.title = t('pageTitle');
  document.querySelector('meta[name="description"]').content = t('metaDescription');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  els.toggle.lang = state.ui === 'uk' ? 'en' : 'uk';
  renderMessage();
  renderReport();
}

function renderMessage() {
  const m = state.message;
  els.status.classList.toggle('error', Boolean(m?.error));
  els.status.textContent = m ? `${m.error ? `${t('errorPrefix')} ` : ''}${t(m.key, ...m.args)}` : '';
}

function renderReport() {
  const report = state.report;
  if (!report) {
    els.report.replaceChildren();
    return;
  }
  const { lang, title, revid, result } = report;
  const n = result.minWords;
  const heading = h('h2', { id: 'report-heading', tabindex: '-1' },
    lang ? h('a', { href: articleUrl(lang, title), lang }, title) : t('pastedTitle'));

  const parts = [
    heading,
    lang ? h('p', { class: 'meta' },
      `${t('checked', report.checkedAt.toLocaleDateString(state.ui, { dateStyle: 'long' }))} · ${t('revision')} `,
      h('a', { href: `https://${host(lang)}/w/index.php?oldid=${revid}` }, String(revid))) : null,
    h('p', { class: 'percent' }, h('strong', {}, `${result.sourcedPercent}%`), t('percentLabel')),
    h('ul', { class: 'counters' },
      ...[
        [t('total'), result.totalParagraphs],
        [t('sourced'), result.sourcedParagraphs],
        [t('flagged', n), result.flagged.length],
        [t('markers'), result.citationNeeded],
      ].map(([label, value]) => h('li', {}, `${label}: `, h('strong', {}, String(value))))),
    h('p', {}, t('threshold', n)),
    h('h3', {}, t('flaggedHeading')),
  ];
  if (!result.flagged.length) parts.push(h('p', {}, t('none', n)));

  // Consecutive flagged paragraphs of one section form a group, in article order.
  let list = null;
  let current;
  for (const f of result.flagged) {
    if (!list || f.section !== current) {
      current = f.section;
      parts.push(f.section === null ? h('h4', {}, t('lead')) : h('h4', { lang }, f.section));
      list = h('ol', { class: 'flagged' });
      parts.push(list);
    }
    const meta = [`#${f.index}`, `${t('words')}: ${f.words}`];
    if (f.citationNeeded > 0) meta.push(`${t('itemMarkers')}: ${f.citationNeeded}`);
    list.append(h('li', {},
      h('p', { class: 'meta' }, meta.join(' · ')),
      h('p', { class: 'excerpt', lang }, f.excerpt),
      lang ? h('a', { href: paragraphUrl(lang, title, f.section, f.excerpt) }, t('open')) : null));
  }
  els.report.replaceChildren(...parts.filter(Boolean));
}

function articleUrl(lang, title) {
  return `https://${host(lang)}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

// Section anchor plus a text fragment on the first four words of the excerpt.
function paragraphUrl(lang, title, section, excerpt) {
  const anchor = section === null ? '' : encodeURIComponent(section.replace(/ /g, '_'));
  const words = excerpt.replace(/…$/, '').split(' ').slice(0, 4);
  words[words.length - 1] = words.at(-1).replace(/[\p{P}]+$/u, '');
  const text = words.filter(Boolean).map((w) => encodeURIComponent(w).replace(/-/g, '%2D')).join('%20');
  return `${articleUrl(lang, title)}#${anchor}:~:text=${text}`;
}

// ---------- wiring ----------

els.toggle.addEventListener('click', () => {
  state.ui = state.ui === 'uk' ? 'en' : 'uk';
  applyStrings();
});

for (const radio of document.querySelectorAll('input[name="mode"]')) {
  radio.addEventListener('change', () => {
    els.wikiForm.hidden = radio.value !== 'wiki';
    els.pasteForm.hidden = radio.value !== 'paste';
  });
}

els.wikiForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = parseInput(els.page.value, els.lang.value);
  run(async (signal) => {
    if (!input) throw new Problem('notWiki');
    if ([...els.lang.options].some((o) => o.value === input.lang)) els.lang.value = input.lang;
    await checkArticle(input.lang, input.title, signal);
  }, els.page);
});

els.random.addEventListener('click', () => run(randomArticle, els.page));

els.pasteForm.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    const result = analyze(els.text.value);
    history.replaceState(null, '', location.pathname);
    if (!result.totalParagraphs) throw new Problem('emptyText');
    show({ lang: null, title: null, text: els.text.value, result }, { key: 'doneText', args: [] });
  }, els.text);
});

applyStrings();

const params = new URLSearchParams(location.search);
const startLang = params.get('wiki');
const startPage = params.get('page');
if (startLang && LANG_CODE.test(startLang) && startPage) {
  if ([...els.lang.options].some((o) => o.value === startLang)) els.lang.value = startLang;
  els.page.value = startPage;
  run((signal) => checkArticle(startLang, startPage, signal), els.page);
}
