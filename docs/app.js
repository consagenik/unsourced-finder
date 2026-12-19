import { analyze } from '../src/analyze.js';
import {
  fetchArticle, randomTitles, searchTitles, suggestTitles, WikipediaError,
} from '../src/wikipedia.js';
import {
  DEFAULT_MIN_WORDS, parseMinWords, reportQuery, withUi, pickUi, groupBySection, talkPageText, formatFromName, wikiCode, guessWikis, findArticle,
} from './report.js';
import { EXAMPLES } from './examples.js';

const STRINGS = {
  uk: {
    pageTitle: 'Абзаци без джерел у статтях Вікіпедії',
    metaDescription: 'Показує, які абзаци статті у Вікіпедії не мають жодної примітки, щоб рецензент знав, що перевіряти першим.',
    crumb: 'Для рецензентів Вікіпедії',
    h1a: 'Абзаци',
    h1b: 'без джерел',
    intro: 'Показує, які абзаци статті у Вікіпедії не мають жодної примітки, щоб рецензент знав, що перевіряти першим.',
    toggle: 'English',
    github: 'Код на GitHub',
    reportBug: 'Повідомити про помилку',
    uiPick: 'Мова сторінки',
    pagePlaceholder: (example) => `Назва статті або посилання, наприклад ${example}`,
    textPlaceholder: 'Вставте текст статті: вікірозмітку або Markdown, формат визначиться сам',
    fileLine: 'Файл .wiki, .md чи .txt до 5 МБ, або перетягніть його в поле',
    fileLineShort: 'Файл до 5 МБ',
    fileOpen: 'Відкрити файл',
    titleHint: 'назва статті',
    wikiPickTitle: 'Мовний розділ Вікіпедії',
    wikiPick: (code) => `Мовний розділ Вікіпедії: ${code}`,
    wikiPickAuto: (code) => `Мовний розділ Вікіпедії: автоматично, зараз ${code}`,
    wikiAuto: 'Автоматично',
    otherCode: 'Інший код',
    useCode: 'Вибрати',
    reportLabel: 'Звіт',
    examplesTitle: 'Приклади',
    examplesHint: 'Натисніть статтю, щоб відкрити її звіт',
    exampleLine: (lang, total, pct) => `${lang} · ${total} абзаців · ${pct}% з джерелами`,
    legendSourced: 'з джерелом',
    legendLong: 'довгий без джерел',
    legendShort: 'короткий без джерел',
    legendNote: 'Один квадрат означає один абзац, у тому порядку, як вони йдуть у статті.',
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
    tryLabel: 'Спробуйте:',
    emptyTitle: 'Введіть назву статті або посилання на неї.',
    emptyPaste: 'Вставте текст статті.',
    langCodeInvalid: 'Потрібен код з адреси Вікіпедії, наприклад be або zh-yue.',
    submit: 'Перевірити',
    random: 'Випадкова стаття',
    textLabel: 'Текст статті',
    fileTooBig: 'Файл більший за 5 МБ, тому його не відкрито.',
    fileUnreadable: 'Не вдалося прочитати файл.',
    submitText: 'Перевірити текст',
    loading: (title) => `Завантажую «${title}»…`,
    loadingRandom: 'Шукаю випадкову статтю…',
    done: (title) => `Звіт для «${title}» готовий.`,
    doneText: 'Звіт для вставленого тексту готовий.',
    errorPrefix: 'Помилка:',
    notFound: (title, host) => `На ${host} немає статті «${title}». Перевірте назву й мову.`,
    notFoundIn: (title, codes) => `Немає статті «${title}» у цих Вікіпедіях: ${codes}. Перевірте назву або виберіть мову кнопкою з глобусом.`,
    maybe: 'Можливо, ви мали на увазі:',
    network: (host) => `Не вдалося зв'язатися з ${host}. Перевірте з'єднання з інтернетом і спробуйте ще раз.`,
    apiError: (info) => `Вікіпедія відповіла помилкою: ${info}`,
    rateLimited: 'Вікіпедія зараз отримує забагато запитів. Спробуйте ще раз за хвилину.',
    empty: (title) => `У статті «${title}» немає жодного абзацу з текстом, тож рахувати нічого.`,
    emptyText: 'У вставленому тексті немає жодного абзацу, тож рахувати нічого.',
    notWiki: 'Це посилання не веде на статтю Вікіпедії. Текст з іншого сайту можна вставити в режимі «Власний текст».',
    pastedTitle: 'Вставлений текст',
    revision: 'версія',
    tabTitle: (title, pct) => `${title}: ${pct}% · ${STRINGS.uk.pageTitle}`,
    copyLink: 'Скопіювати посилання',
    copyTalk: 'Скопіювати для сторінки обговорення',
    copiedLink: 'Посилання на звіт скопійовано.',
    copiedTalk: 'Список для сторінки обговорення скопійовано.',
    copyParagraph: 'Скопіювати абзац',
    copiedParagraph: 'Абзац скопійовано.',
    copyFailed: 'Скопіювати автоматично не вдалося. Текст виділено в полі нижче, скопіюйте його вручну.',
    copyFieldLabel: 'Текст для копіювання',
    copyGroup: 'Скопіювати',
    copyLinkShort: 'Посилання',
    copyTalkShort: 'Вікітекст для обговорення',
    overviewTitle: 'Розділи з довгими абзацами без джерел',
    overviewShort: (n) => `Розділи (${n})`,
    stepDown: 'Менше на 5',
    stepUp: 'Більше на 5',
    percentLabel: 'абзаців мають джерело',
    total: 'Абзаців',
    sourced: 'З джерелами',
    flagged: (n) => `Без джерел, понад ${n} слів`,
    short: (n) => `Без джерел, не більше ${n} слів`,
    markers: 'Позначок «потрібне джерело»',
    addsUp: (a, b, c, total) => `З джерелами, довгі без джерел і короткі без джерел разом: ${a} + ${b} + ${c} = ${total}, тобто всі абзаци.`,
    threshold: (n) => `У список потрапляє абзац, де понад ${n} слів і немає жодної примітки.`,
    thresholdLabel: 'Поріг слів для списку',
    thresholdInvalid: 'Потрібне ціле число, більше за нуль. Звіт лишився з попереднім порогом.',
    thresholdDone: (n) => `Звіт перераховано: у списку абзаци понад ${n} слів.`,
    lead: 'Вступ',
    leadNote: 'Вступ часто навмисно спирається на джерела з основного тексту статті (WP:LEADCITE), тож ці абзаци варто оцінювати окремо.',
    paragraphOf: (i, total) => `Абзац ${i} з ${total}`,
    words: 'слів',
    itemMarkers: 'позначок «потрібне джерело»',
    hasSource: 'є джерело',
    noSource: 'без джерела',
    shortHeading: (n) => `Короткі абзаци без джерел (${n})`,
    markersHeading: (n) => `Абзаци з позначкою «потрібне джерело» (${n})`,
    open: 'Відкрити у Вікіпедії',
    none: (n) => `Абзаців понад ${n} слів без джерел немає.`,
    toTop: 'До початку звіту',
    viewLegend: 'Вигляд звіту',
    viewList: 'Список',
    viewFull: 'Усі абзаци',
    highlightHint: 'Натисніть рядок, щоб сховати або показати його підсвітку.',
    mapNote: 'Один квадрат на абзац, у порядку статті. Натисніть на помаранчевий, щоб перейти до нього.',
    endTitle: (n) => `Кінець списку: ${n} до перевірки`,
    endNote: 'Звіт можна вставити на сторінку обговорення статті у Вікіпедії, щоб інші редактори бачили, що перевірити.',
    copyReport: 'Скопіювати звіт',
    copied: 'Скопійовано',
    endAnother: 'Перевірити іншу статтю',
    endAnotherText: 'Перевірити інший текст',
  },
  en: {
    pageTitle: 'Paragraphs without citations in Wikipedia articles',
    metaDescription: 'Shows which paragraphs of a Wikipedia article have no footnote, so a reviewer knows what to check first.',
    crumb: 'For Wikipedia reviewers',
    h1a: 'Paragraphs',
    h1b: 'without citations',
    intro: 'Shows which paragraphs of a Wikipedia article have no footnote, so a reviewer knows what to check first.',
    toggle: 'Українська',
    github: 'Code on GitHub',
    reportBug: 'Report a bug',
    uiPick: 'Page language',
    pagePlaceholder: (example) => `Article title or link, for example ${example}`,
    textPlaceholder: 'Paste the article text: wikitext or Markdown, the format is detected automatically',
    fileLine: 'A .wiki, .md or .txt file up to 5 MB, or drop it onto the text box',
    fileLineShort: 'File up to 5 MB',
    fileOpen: 'Open a file',
    titleHint: 'article title',
    wikiPickTitle: 'Wikipedia language',
    wikiPick: (code) => `Wikipedia language: ${code}`,
    wikiPickAuto: (code) => `Wikipedia language: automatic, now ${code}`,
    wikiAuto: 'Automatic',
    otherCode: 'Other code',
    useCode: 'Use',
    reportLabel: 'Report',
    examplesTitle: 'Examples',
    examplesHint: 'Click an article to open its report',
    exampleLine: (lang, total, pct) => `${lang} · ${total} paragraphs · ${pct}% with citations`,
    legendSourced: 'with a citation',
    legendLong: 'long, no citation',
    legendShort: 'short, no citation',
    legendNote: 'One square is one paragraph, in the order they appear in the article.',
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
    tryLabel: 'Try:',
    emptyTitle: 'Enter an article title or a link to it.',
    emptyPaste: 'Paste the article text.',
    langCodeInvalid: 'Enter the code from the Wikipedia address, such as be or zh-yue.',
    submit: 'Check',
    random: 'Random article',
    textLabel: 'Article text',
    fileTooBig: 'The file is over 5 MB, so it was not opened.',
    fileUnreadable: "Couldn't read the file.",
    submitText: 'Check text',
    loading: (title) => `Loading "${title}"…`,
    loadingRandom: 'Picking a random article…',
    done: (title) => `The report for "${title}" is ready.`,
    doneText: 'The report for the pasted text is ready.',
    errorPrefix: 'Error:',
    notFound: (title, host) => `There is no article "${title}" on ${host}. Check the title and the language.`,
    notFoundIn: (title, codes) => `No article "${title}" in these Wikipedias: ${codes}. Check the title, or pick the language with the globe button.`,
    maybe: 'Maybe you meant:',
    network: (host) => `Could not reach ${host}. Check your internet connection and try again.`,
    apiError: (info) => `Wikipedia returned an error: ${info}`,
    rateLimited: 'Wikipedia is getting too many requests right now. Try again in a minute.',
    empty: (title) => `"${title}" has no paragraphs with text, so there is nothing to count.`,
    emptyText: 'The pasted text has no paragraphs, so there is nothing to count.',
    notWiki: 'This link does not lead to a Wikipedia article. To check text from another site, paste it in "Your own text" mode.',
    pastedTitle: 'Pasted text',
    revision: 'revision',
    tabTitle: (title, pct) => `${title}: ${pct}% · ${STRINGS.en.pageTitle}`,
    copyLink: 'Copy link',
    copyTalk: 'Copy for a talk page',
    copiedLink: 'Link to the report copied.',
    copiedTalk: 'List for the talk page copied.',
    copyParagraph: 'Copy paragraph',
    copiedParagraph: 'Paragraph copied.',
    copyFailed: "Couldn't copy automatically. The text is selected in the box below, copy it by hand.",
    copyFieldLabel: 'Text to copy',
    copyGroup: 'Copy',
    copyLinkShort: 'Link',
    copyTalkShort: 'Wikitext for the talk page',
    overviewTitle: 'Sections with long paragraphs without citations',
    overviewShort: (n) => `Sections (${n})`,
    stepDown: 'Lower by 5',
    stepUp: 'Raise by 5',
    percentLabel: 'of paragraphs have a citation',
    total: 'Paragraphs',
    sourced: 'With citations',
    flagged: (n) => `No citation, over ${n} words`,
    short: (n) => `No citation, ${n} words or fewer`,
    markers: 'Citation needed tags',
    addsUp: (a, b, c, total) => `With citations, long ones without and short ones without together: ${a} + ${b} + ${c} = ${total}, which is every paragraph.`,
    threshold: (n) => `A paragraph is listed when it has more than ${n} words and no footnote.`,
    thresholdLabel: 'Word threshold for the list',
    thresholdInvalid: 'Enter a whole number greater than zero. The report still uses the previous threshold.',
    thresholdDone: (n) => `Report updated: it now lists paragraphs over ${n} words.`,
    lead: 'Lead',
    leadNote: 'A lead often relies on citations further down in the article on purpose (WP:LEADCITE), so judge these paragraphs separately.',
    paragraphOf: (i, total) => `Paragraph ${i} of ${total}`,
    words: 'words',
    itemMarkers: 'citation needed tags',
    hasSource: 'has a citation',
    noSource: 'no citation',
    shortHeading: (n) => `Short paragraphs without citations (${n})`,
    markersHeading: (n) => `Paragraphs with citation needed tags (${n})`,
    open: 'Open in Wikipedia',
    none: (n) => `No paragraph over ${n} words is missing a citation.`,
    toTop: 'Back to the top of the report',
    viewLegend: 'Report view',
    viewList: 'List',
    viewFull: 'All paragraphs',
    highlightHint: 'Click a row to hide or show its highlight.',
    mapNote: 'One square per paragraph, in article order. Click an orange one to jump to it.',
    endTitle: (n) => `End of the list: ${n} to check`,
    endNote: "You can paste the report on the article's talk page on Wikipedia, so other editors see what to check.",
    copyReport: 'Copy report',
    copied: 'Copied',
    endAnother: 'Check another article',
    endAnotherText: 'Check another text',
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
  examplesBand: $('examples-band'),
  exampleMaps: $('example-maps'),
  toTop: $('to-top'),
};
const buttons = [...document.querySelectorAll('form button[type="submit"]'), els.random];
const radios = [...document.querySelectorAll('input[name="mode"]')];

// Each mode keeps its own last report and message; state.report and state.message are the shown mode's.
const state = {
  ui: 'uk',
  // A wiki picked by hand: it holds until "Automatic" is picked again or the page reloads.
  manual: null,
  // { lang, title }: the wiki a title is known to be on, from the address, a link-like choice
  // (an example, a suggestion) or a shown report.
  pinned: null,
  mode: 'wiki',
  byMode: { wiki: { report: null, message: null }, paste: { report: null, message: null } },
  get report() { return this.byMode[this.mode].report; },
  set report(value) { this.byMode[this.mode].report = value; },
  get message() { return this.byMode[this.mode].message; },
  set message(value) { this.byMode[this.mode].message = value; },
  controller: null,
  busy: false,
  minWords: DEFAULT_MIN_WORDS,
  // 'list' or 'full' (every paragraph, tinted by status); kept across reports in one visit.
  view: 'list',
  // The full view's categories whose highlight is off: 'sourced', 'listed', 'short'. A new report clears it.
  hidden: new Set(),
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

async function fetchAndRemember(lang, title, signal) {
  const article = { ...await fetchArticle(lang, title, { signal, headers: HEADERS }), checkedAt: new Date() };
  remember(lang, article);
  return article;
}

// Adds the search suggestions from one wiki to a notFound problem.
async function withSuggestions(problem, lang, title, signal) {
  const titles = await suggestTitles(lang, title, { signal, headers: HEADERS }).catch((err) => {
    if (signal.aborted) throw err;
    return [];
  });
  problem.suggestions = { lang, titles };
  return problem;
}

// Fetches an article. A missing one becomes notFound, with search suggestions when asked for.
async function loadArticle(lang, title, signal, { suggest = false } = {}) {
  try {
    return await fetchAndRemember(lang, title, signal);
  } catch (e) {
    if (!(e instanceof WikipediaError) || e.code !== 'notFound') throw problemFrom(e, lang);
    const problem = new Problem('notFound', title, host(lang));
    throw suggest ? await withSuggestions(problem, lang, title, signal) : problem;
  }
}

// Shows an article's report. how: 'push' a new history entry, 'replace' the current one, or 'none'.
function present(lang, article, how) {
  const resolved = article.title;
  state.pinned = { lang, title: resolved };
  if (how !== 'none') history[`${how}State`](null, '', reportQuery(lang, resolved, state.minWords, state.ui, state.view));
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

// A title with no known wiki: tried in each candidate wiki in turn while the code in the line
// turns over. Nothing found names the wikis tried and suggests titles from the first one.
async function detectArticle(langs, title, signal) {
  state.message = { key: 'loading', args: [title] };
  renderMessage();
  startRoll();
  let lang = langs[0];
  let found;
  try {
    found = await findArticle(langs, (candidate) => {
      lang = candidate;
      return fetchAndRemember(candidate, title, signal);
    });
  } catch (e) {
    // An aborted search leaves the line to the request that replaced it.
    if (!signal.aborted) stopRoll();
    if (e?.code !== 'notFound' || !e.tried) throw problemFrom(e, lang);
    const problem = e.tried.length > 1 ? new Problem('notFoundIn', title, e.tried.join(', ')) : new Problem('notFound', title, host(e.tried[0]));
    throw await withSuggestions(problem, langs[0], title, signal);
  }
  stopRoll();
  present(found.lang, found.article, 'push');
}

// While the wiki is being found, the code in the line turns over (uk, en, de...); with reduced
// motion it shows a still "…".
const ROLL = ['uk', 'en', 'de', 'pl', 'fr', 'es', 'it', 'ja'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');
let rollTimer = null;
function startRoll() {
  stopRoll();
  els.wikiLine.classList.add('is-guessing');
  if (reducedMotion.matches) {
    els.wikiLineCode.textContent = '…';
    return;
  }
  let i = 0;
  const turn = () => {
    els.wikiLineCode.textContent = ROLL[i++ % ROLL.length];
    els.wikiLineCode.classList.remove('roll');
    void els.wikiLineCode.offsetWidth; // restarts the animation
    els.wikiLineCode.classList.add('roll');
  };
  turn();
  rollTimer = setInterval(turn, 300);
}
function stopRoll() {
  clearInterval(rollTimer);
  rollTimer = null;
  if (!els.wikiLine.classList.contains('is-guessing')) return;
  els.wikiLine.classList.remove('is-guessing');
  els.wikiLineCode.classList.remove('roll');
  renderWikiLine();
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
  stopRoll();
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
    // The error shows in the output panel, so the page stays where it is.
    field.focus({ preventScroll: true });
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
  // The head's right side: a ready Wikipedia report's date and revision, the status text otherwise,
  // hidden from screen readers then because the live region announces it.
  const r = state.report;
  if (panel === 'ready' && r.lang) {
    els.statusView.replaceChildren(`${r.checkedAt.toLocaleDateString(state.ui, { dateStyle: 'long' })} · `,
      h('a', { href: `https://${host(r.lang)}/w/index.php?oldid=${r.revid}`, 'aria-label': `${t('revision')} ${r.revid}` }, `v${r.revid}`));
    els.statusView.removeAttribute('aria-hidden');
  } else {
    els.statusView.textContent = m && !(m.error || NOTICES.has(m.key)) ? messageText(m) : '';
    els.statusView.setAttribute('aria-hidden', 'true');
  }
  // The examples stay above the output, folded once the first report is on its way.
  if (panel !== 'empty' && !state.foldedExamples) {
    state.foldedExamples = true;
    els.examplesBand.open = false;
  }
  renderToTop();
}

// The back-to-top button shows while a ready report's head is above the viewport. The head is
// static markup, so one observer covers the whole visit; renderOutput() re-checks on each state change.
let headAbove = false;
function renderToTop() {
  els.toTop.classList.toggle('is-shown', els.output.dataset.state === 'ready' && headAbove);
}
new IntersectionObserver(([entry]) => {
  headAbove = !entry.isIntersecting && entry.boundingClientRect.top < 0;
  renderToTop();
}).observe(els.output.querySelector('.out-head'));
els.toTop.addEventListener('click', () => {
  $('report-heading').focus({ preventScroll: true });
  els.output.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
});

// One row per example article: its figures and one square per paragraph.
function renderExamples() {
  const set = EXAMPLES[state.ui];
  els.exampleMaps.replaceChildren(...set.map((e) => h('li', {},
    h('button', { type: 'button', 'data-lang': e.lang, 'data-title': e.title },
      h('span', { class: 'mp-t' }, h('strong', { lang: e.lang }, e.title), h('span', {}, t('exampleLine', e.lang, e.total, e.sourcedPercent))),
      h('span', { class: 'mp-m', 'aria-hidden': 'true' }, ...[...e.map].map((c) => h('i', { class: `m-${c}` })))))));
  // "Try": the set's lowest and highest sourced share, as plain links that also open in a new tab.
  for (const chip of els.examples.querySelectorAll('a.chip')) chip.remove();
  els.random.before(...[set[0], set.at(-1)].map((e) => h('a', {
    class: 'chip', lang: e.lang, href: reportQuery(e.lang, e.title, DEFAULT_MIN_WORDS, state.ui),
  }, e.title)));
  // The field's example is the set's shortest title.
  els.page.placeholder = t('pagePlaceholder', set.reduce((a, b) => (b.title.length < a.title.length ? b : a)).title);
}

function show(report, message) {
  // The heading takes focus below, so the panel must already show the report, not the skeleton.
  setBusy(false);
  state.figuresOpen = false;
  state.hidden = new Set();
  state.report = report;
  state.message = message;
  renderMessage();
  renderReport();
  // A report that arrives mid-scroll joins the scroll instead of jumping.
  $('report-heading').focus({ preventScroll: true });
  els.output.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
}

// A check the reader started folds the examples, every time, and brings the output into view.
// Focus left inside the folded examples moves to their summary.
function revealOutput() {
  const summary = els.examplesBand.querySelector('summary');
  const focusInBody = els.examplesBand.contains(document.activeElement) && !summary.contains(document.activeElement);
  els.examplesBand.open = false;
  if (focusInBody) summary.focus({ preventScroll: true });
  els.output.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
}

// ---------- rendering ----------

function applyStrings() {
  document.documentElement.lang = state.ui;
  document.title = t('pageTitle');
  document.querySelector('meta[name="description"]').content = t('metaDescription');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  els.toTop.title = t('toTop');
  els.uiCode.textContent = state.ui;
  for (const radio of document.getElementsByName('ui')) radio.checked = radio.value === state.ui;
  renderWikiLine();
  renderExamples();
  validity();
  els.toggle.lang = state.ui === 'uk' ? 'en' : 'uk';
  renderMessage();
  renderReport();
}

const messageText = (m) => (m ? `${m.error ? `${t('errorPrefix')} ` : ''}${t(m.key, ...m.args)}` : '');

// The message goes to the hidden live region; the panel shows it in its head (renderOutput), or in
// its body for an error or a notice, with the search suggestions as buttons.
function renderMessage() {
  const m = state.message;
  const text = messageText(m);
  const titles = m?.suggestions?.titles ?? [];
  els.status.textContent = titles.length ? `${text} ${t('maybe')} ${titles.join(', ')}` : text;
  const problem = m?.error || NOTICES.has(m?.key);
  els.problem.classList.toggle('error', Boolean(m?.error));
  els.problem.replaceChildren(...(problem ? [
    h('p', {}, text),
    titles.length ? h('div', { class: 'suggest' }, t('maybe'), ...titles.map((title) => h('button', {
      type: 'button', class: 'chip', lang: m.suggestions.lang, 'data-lang': m.suggestions.lang, 'data-title': title,
    }, title))) : null,
  ].filter(Boolean) : []));
  renderOutput();
}

// The browser's own "fill in this field" comes in the browser's language; these follow the page's.
function validity() {
  els.page.setCustomValidity(els.page.value.trim() ? '' : t('emptyTitle'));
  els.text.setCustomValidity(els.text.value.trim() ? '' : t('emptyPaste'));
}

// The wiki a Check starts with, strongest first: a pasted link's own, the wiki the title in the
// field is known to be on, a manual pick, then the guess from the title's letters (with an
// empty field, the UI language's wiki).
function lineWiki(value = els.page.value.trim()) {
  return fixedWiki(value) ?? guessWikis(value, state.ui)[0];
}

// The wiki a Check uses without detection, or null when the title has to be looked for.
function fixedWiki(value) {
  if (URL_LIKE.test(value)) return parseInput(value, null)?.lang ?? null;
  if (state.pinned && value.replace(/_/g, ' ') === state.pinned.title.replace(/_/g, ' ')) return state.pinned.lang;
  return state.manual;
}

// A pick in the globe menu: a code, or null for Automatic.
function pickWiki(code) {
  state.manual = code;
  state.pinned = null;
  let listed = false;
  for (const radio of document.getElementsByName('wiki')) {
    radio.checked = radio.value === (code ?? 'auto');
    listed ||= radio.checked;
  }
  els.wikiCode.value = listed ? '' : code;
  renderWikiLine();
}

// "uk.wikipedia.org › title" under the field: a pasted link shows its own wiki and title.
function renderWikiLine() {
  const value = els.page.value.trim();
  const input = value ? parseInput(value, null) : null;
  const code = lineWiki(value);
  if (!els.wikiLine.classList.contains('is-guessing')) els.wikiLineCode.textContent = code;
  els.wikiLineRest.textContent = ` › ${input ? input.title : value || t('titleHint')}`;
  els.wikiLine.classList.toggle('is-empty', !value);
  els.wikiPickButton.setAttribute('aria-label', state.manual ? t('wikiPick', code) : t('wikiPickAuto', code));
}

function setTitle(value) {
  els.page.value = value;
  validity();
  renderWikiLine();
}

const LINK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
const OPEN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/></svg>';
const TALK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>';
const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function icon(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return template.content.firstChild;
}

function renderReport() {
  const report = state.report;
  if (!report) {
    document.title = t('pageTitle');
    els.report.replaceChildren();
    return;
  }
  const { lang, title, result } = report;
  document.title = t('tabTitle', lang ? title : t('pastedTitle'), result.sourcedPercent);
  const n = result.minWords;
  const total = result.totalParagraphs;
  const listed = result.paragraphs.filter((p) => !p.sourced && p.words > n);
  const short = result.paragraphs.filter((p) => !p.sourced && p.words <= n);

  const head = h('div', { class: 'r-head' },
    h('div', {},
      h('h2', { id: 'report-heading', tabindex: '-1' },
        lang ? h('a', { href: articleUrl(lang, title), lang }, title) : t('pastedTitle'))),
    lang ? h('div', { class: 'seg-copy', role: 'group', 'aria-label': t('copyGroup') },
      h('span', { 'aria-hidden': 'true' }, t('copyGroup')),
      h('button', { type: 'button', id: 'copy-link', 'aria-label': t('copyLink') }, icon(LINK_ICON), t('copyLinkShort')),
      h('button', { type: 'button', id: 'copy-talk', 'aria-label': t('copyTalk') }, icon(TALK_ICON), t('copyTalkShort'))) : null,
    // Every report has it: the copy paragraph button works for pasted text too.
    h('div', { id: 'copy-fallback' }));

  const status = (p) => (p.sourced ? 'sourced' : p.words > n ? 'listed' : 'short');
  // A paragraph's action row: the Wikipedia link (Wikipedia reports only), then the copy button.
  const actions = (p) => h('div', { class: 'item-actions' },
    lang ? h('a', {
      class: 'item-open', href: paragraphUrl(lang, title, p.section, p.excerpt), target: '_blank', rel: 'noopener',
    }, icon(OPEN_ICON), t('open')) : null,
    h('button', { type: 'button', class: 'link', 'data-copy-paragraph': String(p.index) }, icon(COPY_ICON), t('copyParagraph')));
  // A paragraph is one block, tinted by its status like the full view: three lines of its text,
  // the whole of it on a click.
  // Only the main list's cards carry the map's target ids; the folded groups repeat some paragraphs.
  const item = (p, withSource, id) => {
    const meta = [t('paragraphOf', p.index, total), `${t('words')}: ${p.words}`];
    if (p.citationNeeded > 0) meta.push(`${t('itemMarkers')}: ${p.citationNeeded}`);
    if (withSource) meta.push(p.sourced ? t('hasSource') : t('noSource'));
    return h('li', {},
      h('details', { class: `item-d para p-${status(p)}`, name: 'paragraph', id: id ? `p-${p.index}` : null },
        h('summary', { class: 'item-sum' },
          h('span', { class: 'item-meta' }, ...meta.map((m) => h('span', {}, m))),
          h('span', { class: 'item-text', lang }, p.text)),
        actions(p)));
  };
  const sectionName = (section) => (section === null ? t('lead') : h('span', { lang }, section));
  const groupList = (groups, withSource, ids) => groups.flatMap((g, i) => [
    h('h3', { class: 'g-head', ...(ids ? { id: `group-${i + 1}`, tabindex: '-1' } : {}) },
      sectionName(g.section), h('span', { class: 'g-count' }, String(g.items.length))),
    ids && g.section === null ? h('p', { class: 'lead-note' }, t('leadNote')) : null,
    h('ol', { class: 'paras' }, ...g.items.map((p) => item(p, withSource, ids))),
  ]);
  const collapsed = (summary, note, paragraphs, withSource) => h('details', { class: 'more' },
    h('summary', {}, summary),
    note ? h('p', { class: 'more-note' }, note) : null,
    ...groupList(groupBySection(paragraphs), withSource, false));

  const full = state.view === 'full';
  const viewSwitch = h('fieldset', { class: 'seg-top seg-view' },
    h('legend', { class: 'sr' }, t('viewLegend')),
    ...[['list', 'viewList'], ['full', 'viewFull']].map(([value, key]) => h('label', {},
      h('input', {
        type: 'radio', name: 'view', value, checked: state.view === value ? '' : null,
      }), h('span', {}, t(key)))));

  // Full view: every paragraph as an open block, tinted by its status, which the meta line also names.
  const block = (p) => {
    const meta = [t('paragraphOf', p.index, total), `${t('words')}: ${p.words}`];
    if (p.citationNeeded > 0) meta.push(`${t('itemMarkers')}: ${p.citationNeeded}`);
    meta.push(p.sourced ? t('hasSource') : t('noSource'));
    return h('li', { class: `para p-${status(p)}`, id: status(p) === 'listed' ? `p-${p.index}` : null },
      h('span', { class: 'para-meta' }, ...meta.map((m) => h('span', {}, m))),
      h('p', { class: 'para-text', lang }, p.text),
      lang && !p.sourced ? actions(p) : null);
  };
  const fullDoc = () => h('div', { class: ['doc', ...[...state.hidden].map((key) => `hide-${key}`)].join(' ') },
    viewSwitch,
    ...groupBySection(result.paragraphs).flatMap((g) => [
      h('h3', { class: 'g-head' }, sectionName(g.section), h('span', { class: 'g-count' }, String(g.items.length))),
      g.section === null ? h('p', { class: 'lead-note' }, t('leadNote')) : null,
      h('ol', { class: 'paras' }, ...g.items.map(block)),
    ]));

  const groups = groupBySection(listed);
  const marked = result.paragraphs.filter((p) => p.citationNeeded > 0);
  const doc = full ? fullDoc() : h('div', { class: 'doc' },
    viewSwitch,
    groups.length ? h('details', { class: 'nav-c' },
      h('summary', {}, t('overviewShort', groups.length)),
      h('nav', { 'aria-label': t('overviewTitle') },
        h('ul', { class: 'overview' }, ...groups.map((g, i) => h('li', {},
          h('a', { href: `#group-${i + 1}`, lang: g.section === null ? null : lang }, g.section ?? t('lead')),
          h('span', { class: 'ov-n' }, String(g.items.length))))))) : h('p', { class: 'none' }, t('none', n)),
    ...groupList(groups, false, true),
    short.length ? collapsed(t('shortHeading', short.length), t('threshold', n), short, false) : null,
    marked.length ? collapsed(t('markersHeading', marked.length), null, marked, true) : null,
    listed.length ? h('div', { class: 'r-end' },
      h('p', { class: 'r-end-t' }, t('endTitle', listed.length)),
      lang ? h('p', { class: 'r-end-n' }, t('endNote')) : null,
      h('div', { class: 'r-end-a' },
        lang ? h('button', { type: 'button', id: 'copy-report', class: 'r-end-copy' }, icon(TALK_ICON), t('copyReport')) : null,
        h('button', { type: 'button', id: 'another', class: 'link' }, t(lang ? 'endAnother' : 'endAnotherText')))) : null);

  // The article as squares, one per paragraph; a listed one jumps to its card. A mouse shortcut:
  // the list and the Sections nav serve keyboard and screen reader users.
  const map = h('div', { class: 'r-map', 'aria-hidden': 'true' },
    h('div', { class: 'r-map-m' }, ...result.paragraphs.map((p) => {
      const s = status(p);
      return s === 'listed' ? h('a', { class: 'm-l', href: `#p-${p.index}`, tabindex: '-1' }) : h('i', { class: s === 'sourced' ? 'm-s' : 'm-x' });
    })),
    h('p', {}, t('mapNote')));

  const figures = [
    ['total', t('total'), total],
    ['sourced', t('sourced'), result.sourcedParagraphs],
    ['listed', t('flagged', n), listed.length],
    ['short', t('short', n), short.length],
    ['cn', t('markers'), result.citationNeeded],
  ];
  // Side column on a wide screen, always open; a folded block above the paragraphs below the
  // breakpoint, open only when the reader opened it.
  const side = h('aside', { class: 'side' }, h('div', { class: 'stick' }, h('details', { class: 'figs', open: narrow.matches && !state.figuresOpen ? null : '' },
    h('summary', {}, h('strong', {}, `${result.sourcedPercent}%`), ' ', h('span', {}, t('percentLabel'))), h('div', {},
    h('p', { class: 'lead' }, h('strong', {}, `${result.sourcedPercent}%`), t('percentLabel')),
    h('div', { class: 'split', 'aria-hidden': 'true' },
      ...[['sourced', result.sourcedParagraphs], ['listed', listed.length], ['short', short.length]]
        .map(([key, value]) => h('span', { class: `s-${key}`, style: `flex-grow:${value}` }))),
    h('ul', { class: 'counters' }, ...figures.map(([key, label, value]) => {
      const row = [h('span', { class: 'c-label' }, label), h('strong', { class: 'c-num' }, String(value))];
      // In the full view the three status rows switch their highlight on and off.
      if (!full || !HIGHLIGHTS.includes(key)) return h('li', { class: `c c-${key}` }, ...row);
      return h('li', {}, h('button', {
        type: 'button', class: `c c-${key} c-toggle`, 'data-highlight': key, 'aria-pressed': String(!state.hidden.has(key)),
      }, ...row));
    })),
    full ? h('p', { class: 'c-hint' }, t('highlightHint')) : null,
    h('p', { class: 'addsup' }, t('addsUp', result.sourcedParagraphs, listed.length, short.length, total)),
    h('form', { id: 'threshold-form', class: 'threshold', novalidate: '' },
      h('label', { for: 'min-words' }, t('thresholdLabel')),
      h('div', { class: 'stepper' },
        h('button', { type: 'button', 'data-step': '-5', 'aria-label': t('stepDown') }, '−'),
        h('input', {
          type: 'number', id: 'min-words', min: '1', step: '1', inputmode: 'numeric', value: String(n), 'aria-describedby': 'min-help min-error',
        }),
        h('button', { type: 'button', 'data-step': '5', 'aria-label': t('stepUp') }, '+')),
      h('p', { id: 'min-help' }, t('threshold', n)),
      h('p', { id: 'min-error', class: 'field-error' }))))));

  els.report.replaceChildren(head, map, h('div', { class: 'r-body' }, doc, side));
}

const HIGHLIGHTS = ['sourced', 'listed', 'short'];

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
  pickWiki(event.target.value === 'auto' ? null : event.target.value);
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
  pickWiki(code);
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
    stopRoll();
    state.message = null;
  }
  state.mode = mode;
  for (const radio of radios) radio.checked = radio.value === mode;
  const [from, to] = mode === 'wiki' ? [els.pasteForm, els.wikiForm] : [els.wikiForm, els.pasteForm];
  const start = from.getBoundingClientRect().height;
  for (const form of [els.wikiForm, els.pasteForm]) for (const a of form.getAnimations()) a.cancel();
  els.wikiForm.hidden = mode !== 'wiki';
  els.pasteForm.hidden = mode !== 'paste';
  if (!reducedMotion.matches) morphForm(to, start);
  renderMessage();
  renderReport();
}

// The form that comes in grows or shrinks from the old one's height and fades in, so the chips
// below follow smoothly. It clips only while it moves: the wiki-language menu hangs out of it.
function morphForm(form, start) {
  const end = form.getBoundingClientRect().height;
  form.classList.add('is-morphing');
  const animation = form.animate({ height: [`${start}px`, `${end}px`], opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
  // Finish and cancel events come a frame late; a newer animation on the form keeps the class.
  animation.onfinish = animation.oncancel = () => {
    if (!form.getAnimations().length) form.classList.remove('is-morphing');
  };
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
  state.view = params.get('view') === 'full' ? 'full' : 'list';
  if (lang && title && wikiCode(lang)) {
    state.pinned = { lang, title };
    setTitle(title);
    const cached = cache.get(cacheKey(lang, title));
    run((signal) => (cached ? present(lang, cached, 'none') : checkArticle(lang, title, signal, 'replace')), els.page);
    return;
  }
  state.controller?.abort();
  stopRoll();
  state.report = null;
  state.message = null;
  setTitle('');
  renderMessage();
  renderReport();
});

els.wikiForm.addEventListener('submit', (event) => {
  event.preventDefault();
  // A pasted URL brings its own wiki, and so does a title already known to be on one or a manual
  // pick; any other title is looked for in the guessed wikis.
  const value = els.page.value.trim();
  const input = parseInput(value, fixedWiki(value));
  run(async (signal) => {
    if (!input) throw new Problem('notWiki');
    if (input.lang) await checkArticle(input.lang, input.title, signal);
    else await detectArticle(guessWikis(input.title, state.ui), input.title, signal);
  }, els.page);
  revealOutput();
});

els.random.addEventListener('click', () => {
  const lang = lineWiki();
  run((signal) => randomArticle(lang, signal), els.page);
  revealOutput();
});

const runArticle = (lang, title) => {
  state.pinned = { lang, title };
  setTitle(title);
  run((signal) => checkArticle(lang, title, signal), els.page);
  revealOutput();
};

els.exampleMaps.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-title]');
  if (button) runArticle(button.dataset.lang, button.dataset.title);
});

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
  const lang = lineWiki(value);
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

// A new threshold re-runs the analysis on the kept text, with no new request. Focus goes back
// to the control that changed it, which the new render replaced.
function applyThreshold(focusSelector) {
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
  if (report.lang) history.replaceState(null, '', reportQuery(report.lang, report.title, value, state.ui, state.view));
  state.message = { key: 'thresholdDone', args: [value] };
  renderMessage();
  renderReport();
  els.report.querySelector(focusSelector)?.focus();
}

els.report.addEventListener('submit', (event) => {
  if (event.target.id !== 'threshold-form') return;
  event.preventDefault();
  applyThreshold('#min-words');
});
els.report.addEventListener('change', (event) => {
  if (event.target.id === 'min-words') applyThreshold('#min-words');
  else if (event.target.name === 'view') setView(event.target.value);
});

// A view switch re-renders the report from the kept result; focus goes back to the checked radio.
function setView(view) {
  state.view = view;
  const r = state.report;
  if (r.lang) history.replaceState(null, '', reportQuery(r.lang, r.title, r.result.minWords, state.ui, state.view));
  renderReport();
  els.report.querySelector('input[name="view"]:checked')?.focus();
}

// A status row in the full view's figures hides or shows that status's highlight.
els.report.addEventListener('click', (event) => {
  const key = event.target.closest('[data-highlight]')?.dataset.highlight;
  if (!key) return;
  if (!state.hidden.delete(key)) state.hidden.add(key);
  renderReport();
  els.report.querySelector(`[data-highlight="${key}"]`)?.focus();
});
els.report.addEventListener('click', (event) => {
  const step = event.target.closest('[data-step]')?.dataset.step;
  if (!step) return;
  const input = $('min-words');
  input.value = String(Math.max(1, (parseMinWords(input.value) ?? state.report.result.minWords) + Number(step)));
  applyThreshold(`[data-step="${step}"]`);
});

// Copies to the clipboard; when the browser refuses, shows the text selected for a manual copy.
// With a button, the button itself says "copied" for 2 s, its width locked so the row stays put.
async function copy(text, doneKey, button) {
  try {
    await navigator.clipboard.writeText(text);
    // A second click while it says "copied" copies again and leaves the first restore in charge.
    if (button && !button.classList.contains('is-done')) {
      const before = [...button.childNodes];
      button.style.minWidth = `${button.offsetWidth}px`;
      button.replaceChildren(icon(CHECK_ICON), t('copied'));
      button.classList.add('is-done');
      setTimeout(() => {
        button.replaceChildren(...before);
        button.classList.remove('is-done');
        button.style.minWidth = '';
      }, 2000);
    }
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
  const button = event.target.closest('button');
  const id = button?.id;
  const r = state.report;
  if (id === 'copy-link') copy(`${location.origin}${location.pathname}${reportQuery(r.lang, r.title, r.result.minWords, state.ui, state.view)}`, 'copiedLink', button);
  else if (id === 'copy-talk' || id === 'copy-report') copy(talkPageText(state.report), 'copiedTalk', button);
  else if (id === 'another') {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
    (r.lang ? els.page : els.text).focus({ preventScroll: true });
  }
});

// A map square scrolls to its paragraph and opens a list card. No hash navigation: it would fire
// popstate, which reloads the report and closes the card again.
els.report.addEventListener('click', (event) => {
  const link = event.target.closest('.r-map a');
  if (!link) return;
  event.preventDefault();
  const target = $(link.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
  target?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
});

// The copy button sits outside the summary, so a click on it leaves the paragraph as it is.
els.report.addEventListener('click', (event) => {
  const button = event.target.closest('[data-copy-paragraph]');
  if (!button) return;
  const p = state.report.result.paragraphs.find((q) => q.index === Number(button.dataset.copyParagraph));
  copy(p.text, 'copiedParagraph', button);
});

// The figures fold only below the breakpoint where the report becomes one column; the reader's
// choice there survives a new threshold, and a wide screen always shows them.
const narrow = matchMedia('(max-width: 860px)');
els.report.addEventListener('toggle', (event) => {
  // animateDetails() measures a closed height by closing and reopening in one task: that toggle changes nothing.
  if (event.oldState === event.newState) return;
  if (event.target.matches?.('.figs') && narrow.matches) state.figuresOpen = event.target.open;
}, true);
narrow.addEventListener('change', () => {
  const figs = els.report.querySelector('.figs');
  if (figs) figs.open = !narrow.matches || state.figuresOpen;
});

// A reader's click on a collapsible block's summary (Enter and Space arrive as clicks) opens or
// closes it with a height animation; the page's own open and close changes stay instant.
const ANIMATED = '.exbox, .nav-c, .more, .item-d, .figs';
// A details closing with an animation is still open until it ends: its running close animation.
const closing = new WeakMap();

// Animates a details' height from one value to another, clipped while it moves; then() runs at the
// end, and the animation is dropped. A newer click cancels it and starts from the height on screen.
function morphDetails(details, from, to, then) {
  details.classList.add('is-morphing');
  const animation = details.animate({ height: [`${from}px`, `${to}px`] }, { duration: 220, easing: 'ease-out', fill: 'forwards' });
  animation.onfinish = () => {
    then?.();
    animation.cancel();
  };
  // Finish and cancel events come a frame late; a newer animation on the details keeps the class.
  animation.oncancel = () => {
    if (closing.get(details) === animation) closing.delete(details);
    if (!details.getAnimations().length) details.classList.remove('is-morphing');
  };
  return animation;
}

const height = (el) => el.getBoundingClientRect().height;

function animateDetails(details) {
  const open = !details.open || closing.has(details);
  // One paragraph open at a time: the details share a name, so opening one closes the other at once.
  const other = open && details.name ? [...document.querySelectorAll(`details[name="${details.name}"][open]`)].find((d) => d !== details) : null;
  const intoView = () => {
    // When the closed paragraph was above, the page shifts up; the opened one is brought back into view.
    if (open && details.matches('.item-d') && details.getBoundingClientRect().top < 0) details.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  };
  if (reducedMotion.matches) {
    details.open = open;
    intoView();
    return;
  }
  const from = height(details);
  const otherFrom = other ? height(other) : 0;
  for (const el of [details, other]) for (const a of el?.getAnimations() ?? []) a.cancel();
  closing.delete(details);
  let to;
  if (open) {
    details.open = true;
    to = height(details);
  } else {
    // The closed height, measured with no paint in between; the content stays visible while it shrinks.
    details.open = false;
    to = height(details);
    details.open = true;
  }
  const animations = [morphDetails(details, from, to, open ? null : () => { details.open = false; })];
  if (!open) closing.set(details, animations[0]);
  if (other) animations.push(morphDetails(other, otherFrom, height(other)));
  Promise.all(animations.map((a) => a.finished)).then(intoView, () => {});
}

document.addEventListener('click', (event) => {
  const summary = event.target.closest('summary');
  const details = summary?.parentElement;
  if (!details?.matches(ANIMATED) || details.querySelector(':scope > summary') !== summary) return;
  event.preventDefault();
  animateDetails(details);
});

// Section overview links move focus to their group heading, so keyboard users land there too.
els.report.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#group-"]');
  if (!link) return;
  event.preventDefault();
  const heading = $(link.getAttribute('href').slice(1));
  heading?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  heading?.focus({ preventScroll: true });
});

// Analyzes the text box; format undefined means detect it from the text.
function checkText(format) {
  run(async () => {
    const result = analyze(els.text.value, { format, minWords: state.minWords });
    if (!result.totalParagraphs) throw new Problem('emptyText');
    history.pushState({ mode: 'paste' }, '', `?ui=${state.ui}`);
    show({ lang: null, title: null, text: els.text.value, format, result }, { key: 'doneText', args: [] });
  }, els.text);
  revealOutput();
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
state.view = params.get('view') === 'full' ? 'full' : 'list';
if (startLang && wikiCode(startLang) && startPage) {
  state.pinned = { lang: startLang, title: startPage };
  setTitle(startPage);
  run((signal) => checkArticle(startLang, startPage, signal, 'replace'), els.page);
}
