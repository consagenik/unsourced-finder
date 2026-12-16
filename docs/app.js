import { analyze } from '../src/analyze.js';
import {
  fetchArticle, randomTitles, searchTitles, suggestTitles, WikipediaError,
} from '../src/wikipedia.js';
import {
  DEFAULT_MIN_WORDS, parseMinWords, reportQuery, withUi, pickUi, groupBySection, talkPageText, formatFromName, wikiCode,
} from './report.js';

const STRINGS = {
  uk: {
    pageTitle: 'Абзаци без джерел у статтях Вікіпедії',
    metaDescription: 'Показує, які абзаци статті у Вікіпедії не мають жодної примітки, щоб рецензент знав, що перевіряти першим.',
    heading: 'Абзаци без джерел',
    crumb: 'Для рецензентів Вікіпедії',
    h1a: 'Абзаци',
    h1b: 'без джерел',
    intro: 'Показує, які абзаци статті у Вікіпедії не мають жодної примітки, щоб рецензент знав, що перевіряти першим.',
    toggle: 'English',
    github: 'Код на GitHub',
    reportBug: 'Повідомити про помилку',
    uiPick: 'Мова сторінки',
    pagePlaceholder: 'Назва статті або посилання, наприклад Київ',
    textPlaceholder: 'Вставте текст статті: вікірозмітку або Markdown, формат визначиться сам',
    fileLine: 'Файл .wiki, .md чи .txt до 5 МБ, або перетягніть його в поле',
    fileOpen: 'Відкрити файл',
    titleHint: 'назва статті',
    wikiPickTitle: 'Мовний розділ Вікіпедії',
    wikiPick: (code) => `Мовний розділ Вікіпедії: ${code}`,
    otherCode: 'Інший код',
    useCode: 'Вибрати',
    reportLabel: 'Звіт',
    howTitle: 'Як рахує',
    howNote: 'Один квадрат означає один абзац, як у прикладах вище.',
    how1: 'Сторінка бере вікірозмітку статті просто з Вікіпедії й ділить її на абзаци. Розділи на кшталт «Примітки» чи «Посилання» не рахуються.',
    how2: 'Абзац має джерело, якщо в ньому є хоч одна примітка: тег ref, шаблон sfn або схожий.',
    how3: 'У список потрапляють абзаци без жодної примітки, довші за поріг. Типово це 40 слів, поріг можна змінити в самому звіті.',
    how4: 'Позначки «потрібне джерело» рахуються окремо.',
    who1Title: 'Рецензентам і патрулювальникам',
    who1: 'Щоб одразу побачити, з якого розділу почати перевірку.',
    who2Title: 'Авторам',
    who2: 'Щоб перед номінацією знайти абзаци, яким ще бракує джерел. Підходить будь-який мовний розділ Вікіпедії або власний текст у вікірозмітці чи Markdown.',
    footerNote: 'Безкоштовно, код відкритий. Усе рахується у вашому браузері, сервера в нас немає.',
    modeLegend: 'Що перевіряємо',
    modeWiki: 'Статтю з Вікіпедії',
    modePaste: 'Власний текст',
    pageLabel: 'Назва статті або посилання',
    pageHint: 'Наприклад: Київ або https://uk.wikipedia.org/wiki/Київ',
    tryLabel: 'Спробуйте:',
    emptyTitle: 'Введіть назву статті або посилання на неї.',
    emptyPaste: 'Вставте текст статті.',
    langLabel: 'Мова Вікіпедії',
    langOther: 'Інша…',
    langCodeLabel: 'Код мовного розділу',
    langCodeHint: 'Як в адресі: be, ja, pt',
    langCodeInvalid: 'Потрібен код з адреси Вікіпедії, наприклад be або zh-yue.',
    submit: 'Перевірити',
    random: 'Випадкова стаття',
    textLabel: 'Текст статті',
    textHint: 'Вікірозмітка або Markdown, формат визначиться сам.',
    fileLabel: 'Або відкрийте файл',
    fileHint: '.wiki, .md або .txt до 5 МБ. Файл можна й перетягнути в поле з текстом.',
    fileTooBig: 'Файл більший за 5 МБ, тому його не відкрито.',
    fileUnreadable: 'Не вдалося прочитати файл.',
    submitText: 'Перевірити текст',
    loading: (title) => `Завантажую «${title}»…`,
    loadingRandom: 'Шукаю випадкову статтю…',
    done: (title) => `Звіт для «${title}» готовий.`,
    doneText: 'Звіт для вставленого тексту готовий.',
    errorPrefix: 'Помилка:',
    notFound: (title, host) => `На ${host} немає статті «${title}». Перевірте назву й мову.`,
    maybe: 'Можливо, ви мали на увазі:',
    network: (host) => `Не вдалося зв'язатися з ${host}. Перевірте з'єднання з інтернетом і спробуйте ще раз.`,
    apiError: (info) => `Вікіпедія відповіла помилкою: ${info}`,
    rateLimited: 'Вікіпедія зараз отримує забагато запитів. Спробуйте ще раз за хвилину.',
    empty: (title) => `У статті «${title}» немає жодного абзацу з текстом, тож рахувати нічого.`,
    emptyText: 'У вставленому тексті немає жодного абзацу, тож рахувати нічого.',
    notWiki: 'Це посилання не веде на статтю Вікіпедії. Текст з іншого сайту можна вставити в режимі «Власний текст».',
    pastedTitle: 'Вставлений текст',
    checked: (date) => `Перевірено ${date}`,
    revision: 'версія',
    tabTitle: (title, pct) => `${title}: ${pct}% · ${STRINGS.uk.pageTitle}`,
    copyLink: 'Скопіювати посилання',
    copyTalk: 'Скопіювати для сторінки обговорення',
    copiedLink: 'Посилання на звіт скопійовано.',
    copiedTalk: 'Список для сторінки обговорення скопійовано.',
    copyFailed: 'Скопіювати автоматично не вдалося. Текст виділено в полі нижче, скопіюйте його вручну.',
    copyFieldLabel: 'Текст для копіювання',
    percentLabel: 'абзаців мають джерело',
    total: 'Абзаців',
    sourced: 'З джерелами',
    flagged: (n) => `Без джерел, понад ${n} слів`,
    short: (n) => `Без джерел, не більше ${n} слів`,
    markers: 'Позначок «потрібне джерело»',
    addsUp: (a, b, c, total) => `З джерелами, довгі без джерел і короткі без джерел разом: ${a} + ${b} + ${c} = ${total}, тобто всі абзаци.`,
    threshold: (n) => `У список потрапляє абзац, де понад ${n} слів і немає жодної примітки.`,
    thresholdLabel: 'Поріг слів для списку',
    apply: 'Застосувати',
    thresholdInvalid: 'Потрібне ціле число, більше за нуль. Звіт лишився з попереднім порогом.',
    thresholdDone: (n) => `Звіт перераховано: у списку абзаци понад ${n} слів.`,
    flaggedHeading: 'Абзаци без джерел',
    lead: 'Вступ',
    leadNote: 'Вступ часто навмисно спирається на джерела з основного тексту статті (WP:LEADCITE), тож ці абзаци варто оцінювати окремо.',
    overviewLabel: 'Перейти до розділу:',
    paragraphOf: (i, total) => `Абзац ${i} з ${total}`,
    words: 'слів',
    itemMarkers: 'позначок «потрібне джерело»',
    hasSource: 'є джерело',
    noSource: 'без джерела',
    wholeParagraph: 'Показати весь абзац',
    shortHeading: (n) => `Короткі абзаци без джерел (${n})`,
    markersHeading: (n) => `Абзаци з позначкою «потрібне джерело» (${n})`,
    open: 'Відкрити у Вікіпедії',
    none: (n) => `Абзаців понад ${n} слів без джерел немає.`,
  },
  en: {
    pageTitle: 'Paragraphs without citations in Wikipedia articles',
    metaDescription: 'Shows which paragraphs of a Wikipedia article have no footnote, so a reviewer knows what to check first.',
    heading: 'Paragraphs without citations',
    crumb: 'For Wikipedia reviewers',
    h1a: 'Paragraphs',
    h1b: 'without citations',
    intro: 'Shows which paragraphs of a Wikipedia article have no footnote, so a reviewer knows what to check first.',
    toggle: 'Українська',
    github: 'Code on GitHub',
    reportBug: 'Report a bug',
    uiPick: 'Page language',
    pagePlaceholder: 'Article title or link, for example Kyiv',
    textPlaceholder: 'Paste the article text: wikitext or Markdown, the format is detected automatically',
    fileLine: 'A .wiki, .md or .txt file up to 5 MB, or drop it onto the text box',
    fileOpen: 'Open a file',
    titleHint: 'article title',
    wikiPickTitle: 'Wikipedia language',
    wikiPick: (code) => `Wikipedia language: ${code}`,
    otherCode: 'Other code',
    useCode: 'Use',
    reportLabel: 'Report',
    howTitle: 'How it counts',
    howNote: 'One square is one paragraph, as in the examples above.',
    how1: 'The page takes the article\'s wikitext straight from Wikipedia and splits it into paragraphs. Sections such as "References" or "External links" are not counted.',
    how2: 'A paragraph has a citation if it holds at least one footnote: a ref tag, an sfn template or something similar.',
    how3: 'The list shows paragraphs with no footnote that are longer than the threshold. By default that is 40 words, and you can change it in the report itself.',
    how4: 'Citation needed tags are counted separately.',
    who1Title: 'Reviewers and patrollers',
    who1: 'To see at once which section to check first.',
    who2Title: 'Authors',
    who2: 'To find the paragraphs that still need sources before a nomination. Any language edition of Wikipedia works, and so does your own text in wikitext or Markdown.',
    footerNote: 'Free and open source. Everything is counted in your browser; we have no server.',
    modeLegend: 'What to check',
    modeWiki: 'A Wikipedia article',
    modePaste: 'Your own text',
    pageLabel: 'Article title or link',
    pageHint: 'For example: Kyiv or https://en.wikipedia.org/wiki/Kyiv',
    tryLabel: 'Try:',
    emptyTitle: 'Enter an article title or a link to it.',
    emptyPaste: 'Paste the article text.',
    langLabel: 'Wikipedia language',
    langOther: 'Other…',
    langCodeLabel: 'Language code',
    langCodeHint: 'As in the address: be, ja, pt',
    langCodeInvalid: 'Enter the code from the Wikipedia address, such as be or zh-yue.',
    submit: 'Check',
    random: 'Random article',
    textLabel: 'Article text',
    textHint: 'Wikitext or Markdown, the format is detected automatically.',
    fileLabel: 'Or open a file',
    fileHint: '.wiki, .md or .txt, up to 5 MB. You can also drop the file onto the text box.',
    fileTooBig: 'The file is over 5 MB, so it was not opened.',
    fileUnreadable: "Couldn't read the file.",
    submitText: 'Check text',
    loading: (title) => `Loading "${title}"…`,
    loadingRandom: 'Picking a random article…',
    done: (title) => `The report for "${title}" is ready.`,
    doneText: 'The report for the pasted text is ready.',
    errorPrefix: 'Error:',
    notFound: (title, host) => `There is no article "${title}" on ${host}. Check the title and the language.`,
    maybe: 'Maybe you meant:',
    network: (host) => `Could not reach ${host}. Check your internet connection and try again.`,
    apiError: (info) => `Wikipedia returned an error: ${info}`,
    rateLimited: 'Wikipedia is getting too many requests right now. Try again in a minute.',
    empty: (title) => `"${title}" has no paragraphs with text, so there is nothing to count.`,
    emptyText: 'The pasted text has no paragraphs, so there is nothing to count.',
    notWiki: 'This link does not lead to a Wikipedia article. To check text from another site, paste it in "Your own text" mode.',
    pastedTitle: 'Pasted text',
    checked: (date) => `Checked ${date}`,
    revision: 'revision',
    tabTitle: (title, pct) => `${title}: ${pct}% · ${STRINGS.en.pageTitle}`,
    copyLink: 'Copy link',
    copyTalk: 'Copy for a talk page',
    copiedLink: 'Link to the report copied.',
    copiedTalk: 'List for the talk page copied.',
    copyFailed: "Couldn't copy automatically. The text is selected in the box below, copy it by hand.",
    copyFieldLabel: 'Text to copy',
    percentLabel: 'of paragraphs have a citation',
    total: 'Paragraphs',
    sourced: 'With citations',
    flagged: (n) => `No citation, over ${n} words`,
    short: (n) => `No citation, ${n} words or fewer`,
    markers: 'Citation needed tags',
    addsUp: (a, b, c, total) => `With citations, long ones without and short ones without together: ${a} + ${b} + ${c} = ${total}, which is every paragraph.`,
    threshold: (n) => `A paragraph is listed when it has more than ${n} words and no footnote.`,
    thresholdLabel: 'Word threshold for the list',
    apply: 'Apply',
    thresholdInvalid: 'Enter a whole number greater than zero. The report still uses the previous threshold.',
    thresholdDone: (n) => `Report updated: it now lists paragraphs over ${n} words.`,
    flaggedHeading: 'Paragraphs without citations',
    lead: 'Lead',
    leadNote: 'A lead often relies on citations further down in the article on purpose (WP:LEADCITE), so judge these paragraphs separately.',
    overviewLabel: 'Jump to a section:',
    paragraphOf: (i, total) => `Paragraph ${i} of ${total}`,
    words: 'words',
    itemMarkers: 'citation needed tags',
    hasSource: 'has a citation',
    noSource: 'no citation',
    wholeParagraph: 'Show the whole paragraph',
    shortHeading: (n) => `Short paragraphs without citations (${n})`,
    markersHeading: (n) => `Paragraphs with citation needed tags (${n})`,
    open: 'Open in Wikipedia',
    none: (n) => `No paragraph over ${n} words is missing a citation.`,
  },
};

const MAX_FILE = 5 * 1024 * 1024;
const URL_LIKE = /^(?:https?:\/\/|[\w-]+(?:\.[\w-]+)+\/)/i;
// Wikipedia asks tools to name themselves; browsers do not let a page set User-Agent.
const HEADERS = { 'Api-User-Agent': 'unsourced-finder (https://github.com/consagenik/unsourced-finder)' };
// Outcomes shown without the error styling: the request worked, there is just nothing to count.
const NOTICES = new Set(['empty', 'emptyText']);
const $ = (id) => document.getElementById(id);
const els = {
  toggle: $('ui-toggle'),
  uiPick: $('ui-pick'),
  uiCode: $('ui-code'),
  wikiForm: $('wiki-form'),
  page: $('page'),
  wikiPick: $('wiki-pick'),
  wikiPickButton: $('wiki-pick-button'),
  wikiCode: $('wiki-code'),
  wikiCodeUse: $('wiki-code-use'),
  wikiCodeError: $('wiki-code-error'),
  wikiLine: $('wiki-line'),
  wikiLineCode: $('wiki-line-code'),
  wikiLineRest: $('wiki-line-rest'),
  random: $('random'),
  suggestions: $('page-suggestions'),
  examples: $('examples'),
  pasteForm: $('paste-form'),
  text: $('text'),
  file: $('file'),
  fileError: $('file-error'),
  status: $('status'),
  statusView: $('status-view'),
  output: $('output'),
  problem: $('problem'),
  report: $('report'),
};
const buttons = [...document.querySelectorAll('form button[type="submit"]'), els.random];
const radios = [...document.querySelectorAll('input[name="mode"]')];

// Each mode keeps its own last report and message; state.report and state.message are the shown mode's.
const state = {
  ui: 'uk',
  wiki: 'uk',
  mode: 'wiki',
  byMode: { wiki: { report: null, message: null }, paste: { report: null, message: null } },
  get report() { return this.byMode[this.mode].report; },
  set report(value) { this.byMode[this.mode].report = value; },
  get message() { return this.byMode[this.mode].message; },
  set message(value) { this.byMode[this.mode].message = value; },
  controller: null,
  busy: false,
  minWords: DEFAULT_MIN_WORDS,
};

// The last 10 articles, so Back and Forward show a report without fetching it again.
const cache = new Map();
const cacheKey = (lang, title) => `${lang}|${title}`;
function remember(lang, article) {
  cache.delete(cacheKey(lang, article.title));
  cache.set(cacheKey(lang, article.title), article);
  if (cache.size > 10) cache.delete(cache.keys().next().value);
}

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
  if (!URL_LIKE.test(v)) return { lang: fallbackLang, title: v.replace(/_/g, ' ') };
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

// The page's message for a failed API call; anything else passes through.
function problemFrom(e, lang) {
  if (!(e instanceof WikipediaError)) return e;
  return {
    network: () => new Problem('network', host(lang)),
    rateLimited: () => new Problem('rateLimited'),
  }[e.code]?.() ?? new Problem('apiError', e.info ?? e.message);
}

// Fetches an article. A missing one becomes notFound, with search suggestions when asked for.
async function loadArticle(lang, title, signal, { suggest = false } = {}) {
  try {
    const article = { ...await fetchArticle(lang, title, { signal, headers: HEADERS }), checkedAt: new Date() };
    remember(lang, article);
    return article;
  } catch (e) {
    if (!(e instanceof WikipediaError) || e.code !== 'notFound') throw problemFrom(e, lang);
    const problem = new Problem('notFound', title, host(lang));
    if (suggest) {
      const titles = await suggestTitles(lang, title, { signal, headers: HEADERS }).catch((err) => {
        if (signal.aborted) throw err;
        return [];
      });
      problem.suggestions = { lang, titles };
    }
    throw problem;
  }
}

// Shows an article's report. how: 'push' a new history entry, 'replace' the current one, or 'none'.
function present(lang, article, how) {
  const resolved = article.title;
  if (how !== 'none') history[`${how}State`](null, '', reportQuery(lang, resolved, state.minWords, state.ui));
  setTitle(resolved);
  const result = analyze(article.wikitext, { format: 'wikitext', minWords: state.minWords });
  if (!result.totalParagraphs) throw new Problem('empty', resolved);
  const report = {
    lang, title: resolved, revid: article.revid, text: article.wikitext, format: 'wikitext', checkedAt: article.checkedAt, result,
  };
  show(report, { key: 'done', args: [resolved] });
}

async function checkArticle(lang, title, signal, how = 'push') {
  state.message = { key: 'loading', args: [title] };
  renderMessage();
  present(lang, await loadArticle(lang, title, signal, { suggest: true }), how);
}

// Takes up to three random articles in turn and keeps the first with at least three
// paragraphs, so a stub or a disambiguation page is skipped; else the last one fetched.
async function randomArticle(lang, signal) {
  state.message = { key: 'loadingRandom', args: [] };
  renderMessage();
  let titles;
  try {
    titles = await randomTitles(lang, 5, { signal, headers: HEADERS });
  } catch (e) {
    throw problemFrom(e, lang);
  }
  let article;
  for (const title of titles.slice(0, 3)) {
    article = await loadArticle(lang, title, signal);
    if (analyze(article.wikitext, { format: 'wikitext' }).totalParagraphs >= 3) break;
  }
  if (!article) throw new Problem('apiError', 'list=random');
  present(lang, article, 'push');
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
    if (state.mode === 'wiki' && !NOTICES.has(problem.key)) dropArticleFromUrl();
    state.report = null;
    state.message = {
      key: problem.key, args: problem.args, error: !NOTICES.has(problem.key), suggestions: problem.suggestions,
    };
    renderReport();
    renderMessage();
    field.focus();
  } finally {
    if (state.controller === controller) setBusy(false);
  }
}

// After an error the address must not bring back an earlier report on reload. When the entry
// belongs to the report on screen, a new entry keeps that report one Back step away.
function dropArticleFromUrl() {
  const params = new URLSearchParams(location.search);
  if (!params.has('page')) return;
  const shown = state.report?.lang === params.get('wiki') && state.report?.title === params.get('page');
  history[shown ? 'pushState' : 'replaceState'](null, '', `?ui=${state.ui}`);
}

function setBusy(busy) {
  state.busy = busy;
  els.report.setAttribute('aria-busy', String(busy));
  for (const b of buttons) b.disabled = busy;
  renderOutput();
}

// The output panel shows one part at a time: the skeleton while loading, the report, or a problem.
function renderOutput() {
  const m = state.message;
  let panel = 'empty';
  if (state.busy) panel = 'loading';
  else if (state.report) panel = 'ready';
  else if (m?.error || NOTICES.has(m?.key)) panel = 'error';
  els.output.dataset.state = panel;
}

function show(report, message) {
  // The heading takes focus below, so the panel must already show the report, not the skeleton.
  setBusy(false);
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
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  els.uiCode.textContent = state.ui;
  for (const radio of document.getElementsByName('ui')) radio.checked = radio.value === state.ui;
  renderWikiLine();
  for (const link of els.examples.querySelectorAll('a')) {
    const params = new URLSearchParams(link.search);
    link.setAttribute('href', reportQuery(params.get('wiki'), params.get('page'), DEFAULT_MIN_WORDS, state.ui));
  }
  validity();
  els.toggle.lang = state.ui === 'uk' ? 'en' : 'uk';
  renderMessage();
  renderReport();
}

// The message goes to the hidden live region; the panel shows it in its head, or in its body
// for an error or a notice, with the search suggestions as buttons.
function renderMessage() {
  const m = state.message;
  const text = m ? `${m.error ? `${t('errorPrefix')} ` : ''}${t(m.key, ...m.args)}` : '';
  const titles = m?.suggestions?.titles ?? [];
  els.status.textContent = titles.length ? `${text} ${t('maybe')} ${titles.join(', ')}` : text;
  const problem = m?.error || NOTICES.has(m?.key);
  els.statusView.textContent = problem ? '' : text;
  els.problem.classList.toggle('error', Boolean(m?.error));
  els.problem.replaceChildren(...(problem ? [
    h('p', {}, text),
    titles.length ? h('div', { class: 'suggest' }, t('maybe'), ...titles.map((title) => h('button', {
      type: 'button', class: 'chip', lang: m.suggestions.lang, 'data-lang': m.suggestions.lang, 'data-title': title,
    }, title))) : null,
  ] : []));
  renderOutput();
}

// The browser's own "fill in this field" comes in the browser's language; these follow the page's.
function validity() {
  els.page.setCustomValidity(els.page.value.trim() ? '' : t('emptyTitle'));
  els.text.setCustomValidity(els.text.value.trim() ? '' : t('emptyPaste'));
}

// The Wikipedia to look titles up in: one from the globe picker's list, or a code typed there.
function selectLang(code) {
  state.wiki = code;
  let listed = false;
  for (const radio of document.getElementsByName('wiki')) {
    radio.checked = radio.value === code;
    listed ||= radio.checked;
  }
  els.wikiCode.value = listed ? '' : code;
  renderWikiLine();
}

// "uk.wikipedia.org › title" under the field: a pasted link shows its own wiki and title.
function renderWikiLine() {
  const value = els.page.value.trim();
  const input = value ? parseInput(value, state.wiki) : null;
  els.wikiLineCode.textContent = input?.lang ?? state.wiki;
  els.wikiLineRest.textContent = ` › ${input ? input.title : value || t('titleHint')}`;
  els.wikiLine.classList.toggle('is-empty', !value);
  els.wikiPickButton.setAttribute('aria-label', t('wikiPick', state.wiki));
}

function setTitle(value) {
  els.page.value = value;
  validity();
  renderWikiLine();
}

function renderReport() {
  const report = state.report;
  if (!report) {
    document.title = t('pageTitle');
    els.report.replaceChildren();
    return;
  }
  const { lang, title, revid, result } = report;
  document.title = t('tabTitle', lang ? title : t('pastedTitle'), result.sourcedPercent);
  const n = result.minWords;
  const listed = result.paragraphs.filter((p) => !p.sourced && p.words > n);
  const short = result.paragraphs.filter((p) => !p.sourced && p.words <= n);
  const heading = h('h2', { id: 'report-heading', tabindex: '-1' },
    lang ? h('a', { href: articleUrl(lang, title), lang }, title) : t('pastedTitle'));

  const parts = [
    heading,
    lang ? h('p', { class: 'meta' },
      `${t('checked', report.checkedAt.toLocaleDateString(state.ui, { dateStyle: 'long' }))} · ${t('revision')} `,
      h('a', { href: `https://${host(lang)}/w/index.php?oldid=${revid}` }, String(revid))) : null,
    lang ? h('div', { class: 'actions' },
      h('button', { type: 'button', id: 'copy-link', class: 'secondary' }, t('copyLink')),
      h('button', { type: 'button', id: 'copy-talk', class: 'secondary' }, t('copyTalk'))) : null,
    lang ? h('div', { id: 'copy-fallback' }) : null,
    h('p', { class: 'percent' }, h('strong', {}, `${result.sourcedPercent}%`), t('percentLabel')),
    h('ul', { class: 'counters' },
      ...[
        [t('total'), result.totalParagraphs],
        [t('sourced'), result.sourcedParagraphs],
        [t('flagged', n), listed.length],
        [t('short', n), short.length],
        [t('markers'), result.citationNeeded],
      ].map(([label, value]) => h('li', {}, `${label}: `, h('strong', {}, String(value))))),
    h('p', {}, t('addsUp', result.sourcedParagraphs, listed.length, short.length, result.totalParagraphs)),
    h('p', {}, t('threshold', n)),
    h('form', { id: 'threshold-form', class: 'threshold', novalidate: '' },
      h('label', { class: 'label', for: 'min-words' }, t('thresholdLabel')),
      h('div', { class: 'row' },
        h('input', {
          type: 'number', id: 'min-words', min: '1', step: '1', inputmode: 'numeric', value: String(n), 'aria-describedby': 'min-error',
        }),
        h('button', { type: 'submit', class: 'secondary' }, t('apply'))),
      h('p', { id: 'min-error', class: 'field-error' })),
    h('h3', {}, t('flaggedHeading')),
  ];
  if (!listed.length) parts.push(h('p', {}, t('none', n)));

  const item = (p, withSource) => {
    const meta = [t('paragraphOf', p.index, result.totalParagraphs), `${t('words')}: ${p.words}`];
    if (p.citationNeeded > 0) meta.push(`${t('itemMarkers')}: ${p.citationNeeded}`);
    if (withSource) meta.push(p.sourced ? t('hasSource') : t('noSource'));
    return h('li', {},
      h('p', { class: 'meta' }, meta.join(' · ')),
      h('p', { class: 'excerpt', lang }, p.excerpt),
      p.text !== p.excerpt
        ? h('details', {}, h('summary', {}, t('wholeParagraph')), h('p', { class: 'excerpt', lang }, p.text))
        : null,
      lang ? h('a', { href: paragraphUrl(lang, title, p.section, p.excerpt) }, t('open')) : null);
  };
  const sectionHeading = (section, attrs = {}) => (section === null
    ? h('h4', attrs, t('lead'))
    : h('h4', { ...attrs, lang }, section));

  const groups = groupBySection(listed);
  if (groups.length) {
    parts.push(
      h('p', { id: 'overview-label', class: 'meta' }, t('overviewLabel')),
      h('nav', { 'aria-labelledby': 'overview-label' },
        h('ul', { class: 'overview' }, ...groups.map((g, i) => h('li', {},
          h('a', { href: `#group-${i + 1}`, lang: g.section === null ? null : lang }, g.section ?? t('lead')),
          `: ${g.items.length}`)))),
    );
  }
  groups.forEach((g, i) => parts.push(
    sectionHeading(g.section, { id: `group-${i + 1}`, tabindex: '-1' }),
    g.section === null ? h('p', { class: 'meta' }, t('leadNote')) : null,
    h('ol', { class: 'flagged' }, ...g.items.map((p) => item(p, false))),
  ));

  const collapsed = (summary, paragraphs, withSource) => h('details', { class: 'more' },
    h('summary', {}, summary),
    ...groupBySection(paragraphs).flatMap((g) => [
      sectionHeading(g.section),
      h('ol', { class: 'flagged' }, ...g.items.map((p) => item(p, withSource))),
    ]));
  if (short.length) parts.push(collapsed(t('shortHeading', short.length), short, false));
  const marked = result.paragraphs.filter((p) => p.citationNeeded > 0);
  if (marked.length) parts.push(collapsed(t('markersHeading', marked.length), marked, true));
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

function setUi(ui) {
  state.ui = ui;
  try {
    localStorage.setItem('ui', state.ui);
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
  history.replaceState(history.state, '', withUi(location.search, state.ui));
  applyStrings();
}

els.toggle.addEventListener('click', () => setUi(state.ui === 'uk' ? 'en' : 'uk'));

// The two dropdowns close on Esc and on a click outside, and give focus back to their button.
function closePick(pick) {
  if (!pick.open) return;
  pick.open = false;
  pick.querySelector('summary').focus();
}
for (const pick of [els.uiPick, els.wikiPick]) {
  pick.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && pick.open) {
      event.preventDefault();
      closePick(pick);
    }
  });
}
document.addEventListener('click', (event) => {
  for (const pick of [els.uiPick, els.wikiPick]) if (pick.open && !pick.contains(event.target)) pick.open = false;
});
els.uiPick.addEventListener('change', (event) => {
  if (event.target.name !== 'ui') return;
  setUi(event.target.value);
  closePick(els.uiPick);
});

els.wikiPick.addEventListener('change', (event) => {
  if (event.target.name !== 'wiki') return;
  selectLang(event.target.value);
  closePick(els.wikiPick);
});

// A typed code is used only when it looks like a Wikipedia address part (be, zh-yue).
function useWikiCode() {
  const code = wikiCode(els.wikiCode.value);
  if (code) els.wikiCode.removeAttribute('aria-invalid');
  else els.wikiCode.setAttribute('aria-invalid', 'true');
  els.wikiCodeError.textContent = code ? '' : t('langCodeInvalid');
  if (!code) {
    els.wikiCode.focus();
    return;
  }
  selectLang(code);
  closePick(els.wikiPick);
}
els.wikiCodeUse.addEventListener('click', useWikiCode);
els.wikiCode.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  useWikiCode();
});
els.wikiCode.addEventListener('input', () => {
  els.wikiCode.removeAttribute('aria-invalid');
  els.wikiCodeError.textContent = '';
});

// Shows a mode with its own last report and message. A request still running belongs to the
// mode being left, so it is cancelled.
function setMode(mode) {
  if (mode === state.mode) return;
  if (state.busy) {
    state.controller?.abort();
    state.message = null;
  }
  state.mode = mode;
  for (const radio of radios) radio.checked = radio.value === mode;
  els.wikiForm.hidden = mode !== 'wiki';
  els.pasteForm.hidden = mode !== 'paste';
  renderMessage();
  renderReport();
}

for (const radio of radios) radio.addEventListener('change', () => setMode(radio.value));

// Back and Forward: a report URL shows that report (from the cache when it is there), a paste
// entry shows the paste mode, anything else the empty first screen.
window.addEventListener('popstate', () => {
  if (history.state?.mode === 'paste') {
    setMode('paste');
    return;
  }
  setMode('wiki');
  const params = new URLSearchParams(location.search);
  const lang = params.get('wiki');
  const title = params.get('page');
  state.minWords = parseMinWords(params.get('min')) ?? DEFAULT_MIN_WORDS;
  if (lang && title && wikiCode(lang)) {
    selectLang(lang);
    setTitle(title);
    const cached = cache.get(cacheKey(lang, title));
    run((signal) => (cached ? present(lang, cached, 'none') : checkArticle(lang, title, signal, 'replace')), els.page);
    return;
  }
  state.controller?.abort();
  state.report = null;
  state.message = null;
  setTitle('');
  renderMessage();
  renderReport();
});

els.wikiForm.addEventListener('submit', (event) => {
  event.preventDefault();
  // A pasted URL brings its own language; a title is looked up in the picked one.
  const input = parseInput(els.page.value, state.wiki);
  run(async (signal) => {
    if (!input) throw new Problem('notWiki');
    selectLang(input.lang);
    await checkArticle(input.lang, input.title, signal);
  }, els.page);
});

els.random.addEventListener('click', () => {
  const lang = state.wiki;
  run((signal) => randomArticle(lang, signal), els.page);
});

const runArticle = (lang, title) => {
  selectLang(lang);
  setTitle(title);
  run((signal) => checkArticle(lang, title, signal), els.page);
};

els.problem.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-title]');
  if (button) runArticle(button.dataset.lang, button.dataset.title);
});

// Example links work as plain links; a plain click runs the report in place.
els.examples.addEventListener('click', (event) => {
  const link = event.target.closest('a.chip');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const params = new URLSearchParams(link.search);
  runArticle(params.get('wiki'), params.get('page'));
});

// Title autocomplete: one search 250 ms after typing stops, the previous one aborted.
let searchTimer;
let searchController;
els.page.addEventListener('input', () => {
  validity();
  renderWikiLine();
  clearTimeout(searchTimer);
  searchController?.abort();
  const value = els.page.value.trim();
  if (value.length < 2 || URL_LIKE.test(value)) {
    els.suggestions.replaceChildren();
    return;
  }
  if ([...els.suggestions.options].some((o) => o.value === els.page.value)) return;
  const lang = state.wiki;
  searchTimer = setTimeout(async () => {
    const controller = new AbortController();
    searchController = controller;
    try {
      const titles = await searchTitles(lang, value, { signal: controller.signal, headers: HEADERS });
      if (!controller.signal.aborted) els.suggestions.replaceChildren(...titles.map((title) => h('option', { value: title })));
    } catch {
      // Silent: autocomplete is a convenience, the form still works without it.
    }
  }, 250);
});
els.text.addEventListener('input', validity);

// A new threshold re-runs the analysis on the kept text, with no new request.
els.report.addEventListener('submit', (event) => {
  if (event.target.id !== 'threshold-form') return;
  event.preventDefault();
  const input = $('min-words');
  const value = parseMinWords(input.value);
  if (value === null) {
    input.setAttribute('aria-invalid', 'true');
    $('min-error').textContent = t('thresholdInvalid');
    input.focus();
    return;
  }
  const report = state.report;
  state.minWords = value;
  report.result = analyze(report.text, { format: report.format, minWords: value });
  if (report.lang) history.replaceState(null, '', reportQuery(report.lang, report.title, value, state.ui));
  state.message = { key: 'thresholdDone', args: [value] };
  renderMessage();
  renderReport();
  $('min-words').focus();
});

// Copies to the clipboard; when the browser refuses, shows the text selected for a manual copy.
async function copy(text, doneKey) {
  try {
    await navigator.clipboard.writeText(text);
    $('copy-fallback').replaceChildren();
    state.message = { key: doneKey, args: [] };
  } catch {
    const area = h('textarea', { id: 'copy-text', readonly: '', rows: '6' });
    area.value = text;
    $('copy-fallback').replaceChildren(h('label', { class: 'label', for: 'copy-text' }, t('copyFieldLabel')), area);
    area.focus();
    area.select();
    state.message = { key: 'copyFailed', args: [] };
  }
  renderMessage();
}

els.report.addEventListener('click', (event) => {
  const id = event.target.closest('button')?.id;
  const r = state.report;
  if (id === 'copy-link') copy(`${location.origin}${location.pathname}${reportQuery(r.lang, r.title, r.result.minWords, state.ui)}`, 'copiedLink');
  else if (id === 'copy-talk') copy(talkPageText(state.report), 'copiedTalk');
});

// Section overview links move focus to their group heading, so keyboard users land there too.
els.report.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#group-"]');
  if (!link) return;
  event.preventDefault();
  $(link.getAttribute('href').slice(1))?.focus();
});

// Analyzes the text box; format undefined means detect it from the text.
function checkText(format) {
  run(async () => {
    const result = analyze(els.text.value, { format, minWords: state.minWords });
    if (!result.totalParagraphs) throw new Problem('emptyText');
    history.pushState({ mode: 'paste' }, '', `?ui=${state.ui}`);
    show({ lang: null, title: null, text: els.text.value, format, result }, { key: 'doneText', args: [] });
  }, els.text);
}

els.pasteForm.addEventListener('submit', (event) => {
  event.preventDefault();
  checkText(undefined);
});

// A chosen or dropped file goes into the text box and is analyzed right away.
async function openFile(file) {
  els.fileError.textContent = '';
  if (!file) return;
  if (file.size > MAX_FILE) {
    els.fileError.textContent = t('fileTooBig');
    return;
  }
  try {
    els.text.value = await file.text();
  } catch {
    els.fileError.textContent = t('fileUnreadable');
    return;
  }
  validity();
  // As in the design, the line next to the file button names the file it opened.
  $('file-hint').textContent = file.name;
  checkText(formatFromName(file.name));
}

els.file.addEventListener('change', () => openFile(els.file.files[0]));
// Dropped text still lands in the box as usual; only a dropped file is taken over.
const hasFile = (event) => event.dataTransfer?.types.includes('Files');
els.text.addEventListener('dragover', (event) => {
  if (hasFile(event)) event.preventDefault();
});
els.text.addEventListener('drop', (event) => {
  if (!hasFile(event)) return;
  event.preventDefault();
  openFile(event.dataTransfer.files[0]);
});

const params = new URLSearchParams(location.search);
let storedUi = null;
try {
  storedUi = localStorage.getItem('ui');
} catch {
  // Storage off: fall back to the browser's languages.
}
state.ui = pickUi({ param: params.get('ui'), stored: storedUi, languages: navigator.languages ?? [navigator.language] });
applyStrings();

const startLang = params.get('wiki');
const startPage = params.get('page');
state.minWords = parseMinWords(params.get('min')) ?? DEFAULT_MIN_WORDS;
if (startLang && wikiCode(startLang) && startPage) {
  selectLang(startLang);
  setTitle(startPage);
  run((signal) => checkArticle(startLang, startPage, signal, 'replace'), els.page);
}
