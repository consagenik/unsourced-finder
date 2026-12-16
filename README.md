# unsourced-finder

[Українська](#українська) · [English](#english)

![Сторінка Unsourced Finder: поле для назви статті й приклади / The Unsourced Finder page: the article title field and examples](docs/screenshot.webp)

## Українська

Шукає в статті абзаци без джерел. Читає статті Вікіпедії (вікірозмітку) і тексти в Markdown. Інструмент для рецензентів і редакторів: він показує, з яких абзаців варто почати перевірку. Чи правдиві самі твердження, вирішує людина.

### Сторінка

Сторінка: https://consagenik.github.io/unsourced-finder/docs/

Готовий звіт відкривається одним посиланням, наприклад [звіт для статті «Київ»](https://consagenik.github.io/unsourced-finder/docs/?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2). У параметрах `wiki` (мовний розділ) і `page` (назва статті) можна вказати свої значення. Статтю не з Вікіпедії можна вставити на сторінці як текст.

Під назвою статті у звіті стоять дата перевірки й номер перевіреної версії. Посилання на звіт завжди відкриває поточну версію статті, тож за тиждень цифри можуть бути інші. Поріг слів можна змінити прямо у звіті, тоді в посиланні з'явиться `min=`, наприклад `&min=60`. Кнопки під назвою копіюють посилання на звіт або список абзаців у вікірозмітці для сторінки обговорення.

Мову інтерфейсу сторінка бере з параметра `ui=` (`uk` або `en`), далі з вашого попереднього вибору, а якщо його немає, з мов браузера. Посилання на звіт завжди містить `ui=`. Розділ Вікіпедії, якого немає в списку, можна вибрати через «Інша…» і код з адреси, наприклад `be`. У режимі «Власний текст» можна відкрити або перетягнути файл `.wiki`, `.md` чи `.txt`. Поки ви вводите назву, сторінка підказує статті, а коли статті з такою назвою немає, пропонує схожі.

### Командний рядок

Потрібен Node.js 20 або новіший, залежностей немає.

```sh
node src/cli.js examples/gaps.wiki                    # звіт українською
node src/cli.js examples/gaps.wiki --lang en          # звіт англійською
node src/cli.js examples/gaps.wiki examples/notes.md  # звіт для кожного файлу
cat examples/notes.md | node src/cli.js -             # текст зі стандартного вводу
node src/cli.js --wiki uk Київ                        # стаття з Вікіпедії за назвою
node src/cli.js examples/gaps.wiki --min-words 60     # інший поріг слів
node src/cli.js examples/notes.md --json              # результат у JSON
node src/cli.js --help                                # довідка
node --test                                           # тести
```

Формат визначається за розширенням (`.wiki`, `.wikitext`, `.md`, `.markdown`), для інших файлів і стандартного вводу за вмістом. Якщо якийсь файл не вдалося прочитати, решта звітів однаково друкується, а команда завершується з кодом 1.

Назву статті з пробілами для `--wiki` беріть у лапки: `--wiki en "New York City"`. Звіт починається з назви статті після переадресацій і посилання на версію, яку перевірено.

`--json` тепер повертає ще й `paragraphs`: усі враховані абзаци з повним текстом і позначкою `sourced`, чи є в абзаці джерело. Для кількох файлів результат буде масивом, де в кожного звіту є поле `file`. З `--wiki` додаються `wiki`, `title` і `revid`.

### Як рахується

- Абзац: рядки тексту поспіль, без порожнього рядка між ними. Заголовки, пункти списків, таблиці, картки, файли й категорії абзацами не вважаються.
- Відсоток: абзаци з джерелом, поділені на всі враховані абзаци, короткі теж.
- У список потрапляє абзац, де більше ніж 40 слів (або значення `--min-words`) і немає жодного джерела. Абзац рівно на 40 слів не потрапляє.
- Джерело у вікірозмітці: `<ref>…</ref>`, `<ref name="…" />` і шаблони `{{sfn}}`, `{{sfnp}}`, `{{sfnm}}`, `{{harv}}`, `{{harvnb}}`, `{{harvp}}`, `{{r}}`. У Markdown: `[1]` і виноски `[^1]`.
- Джерелом не вважаються `{{efn}}`, звичайні посилання й посилання на кшталт `[текст][1]`. Позначки «потрібне джерело» (`{{citation needed}}`, `{{cn}}`, `{{fact}}`, `{{Джерело?}}`, `{{Потрібне джерело}}`) теж не джерело, їх рахують окремо.
- Службові розділи пропускаються разом із підрозділами: Примітки, Виноски, Джерела, Посилання, Зовнішні посилання, Література, Додаткова література, Бібліографія, Джерела та література, Література та джерела, Див. також, Дивіться також, References, Notes, Footnotes, Citations, Sources, Bibliography, Further reading, External links, See also, Notes and references, Works cited.

### Обмеження

- Примітка в абзаці ще не означає, що джерело надійне або що воно підтверджує текст.
- Вікірозмітка розбирається спрощено. Вкладені чи незвичні шаблони можуть збити підрахунок.
- Текст лишається тільки від шаблонів, які інструмент знає: `{{lang}}`, `{{convert}}`, `{{ill}}`, `{{нп}}`, `{{nowrap}}` і ще кількох. Будь-який інший шаблон викидається разом із текстом, який він виводить.
- Вступ статті часто навмисно має менше приміток (WP:LEADCITE), тому позначені абзаци вступу варто оцінювати окремо.
- Блоки коду в Markdown рахуються як абзаци.
- Посилання «Відкрити у Вікіпедії» веде до абзацу через текстовий фрагмент (`#:~:text=`). Якщо браузер його не підтримує або текст не збігся, сторінка відкриється на початку розділу.
- Тайська, лаоська, кхмерська й бірманська пишуться без пробілів між словами, тому кількість слів для них ненадійна.

### Ліцензія

MIT, див. [LICENSE](LICENSE). Шрифти Manrope і Source Serif 4 у `docs/fonts/` поширюються за SIL Open Font License 1.1, тексти ліцензій лежать поруч зі шрифтами.

## English

Finds paragraphs without citations in an article. It reads Wikipedia articles (wikitext) and Markdown. It is a tool for reviewers and editors: it shows which paragraphs to check first. Whether the claims are true is still for a person to decide.

### Web page

The page: https://consagenik.github.io/unsourced-finder/docs/

A finished report opens from a single link, for example [the report for the article «Київ»](https://consagenik.github.io/unsourced-finder/docs/?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2). Put your own values in `wiki` (the language edition) and `page` (the article title). An article from outside Wikipedia can be pasted on the page as text.

Under the article title the report shows when it was checked and which revision it read. A report link always opens the current version of the article, so the numbers may differ a week later. The word threshold can be changed in the report itself, and the link then gets `min=`, for example `&min=60`. The buttons under the title copy the report link or a wikitext list of the paragraphs for the article's talk page.

The page takes its interface language from the `ui=` parameter (`uk` or `en`), then from your last choice, and failing that from the browser's languages. A report link always carries `ui=`. A Wikipedia that is not in the list can be picked with "Other…" and the code from its address, such as `be`. In "Your own text" mode you can open or drop a `.wiki`, `.md` or `.txt` file. While you type a title the page suggests articles, and when no article has that title it offers similar ones.

### Command line

Needs Node.js 20 or newer, no dependencies.

```sh
node src/cli.js examples/gaps.wiki                    # report (in Ukrainian)
node src/cli.js examples/gaps.wiki --lang en          # report in English
node src/cli.js examples/gaps.wiki examples/notes.md  # a report for each file
cat examples/notes.md | node src/cli.js -             # text from standard input
node src/cli.js --wiki en Kyiv                        # a Wikipedia article by title
node src/cli.js examples/gaps.wiki --min-words 60     # a different word limit
node src/cli.js examples/notes.md --json              # result as JSON
node src/cli.js --help                                # help
node --test                                           # tests
```

The format comes from the extension (`.wiki`, `.wikitext`, `.md`, `.markdown`); other files and standard input are detected by their content. If a file can't be read, the other reports still print and the command exits with code 1.

Quote a `--wiki` title that has spaces: `--wiki en "New York City"`. The report starts with the article's title after redirects and a link to the revision that was checked.

`--json` now also returns `paragraphs`: every counted paragraph with its full text and a `sourced` flag that says whether it has a citation. With several files the result is an array, and each report in it has a `file` field. `--wiki` adds `wiki`, `title` and `revid`.

### How it counts

- A paragraph is a run of text lines with no blank line between them. Headings, list items, tables, infoboxes, files and categories are not paragraphs.
- The percent is paragraphs with a citation divided by all counted paragraphs, short ones included.
- A paragraph is listed when it has more than 40 words (or the `--min-words` value) and no citation. A paragraph of exactly 40 words is not listed.
- Citations in wikitext: `<ref>…</ref>`, `<ref name="…" />` and the templates `{{sfn}}`, `{{sfnp}}`, `{{sfnm}}`, `{{harv}}`, `{{harvnb}}`, `{{harvp}}`, `{{r}}`. In Markdown: `[1]` and footnotes `[^1]`.
- `{{efn}}`, plain links and reference-style links such as `[text][1]` do not count. Citation needed tags (`{{citation needed}}`, `{{cn}}`, `{{fact}}`, `{{Джерело?}}`, `{{Потрібне джерело}}`) are not citations either; they are counted separately.
- Service sections are skipped with their subsections: Примітки, Виноски, Джерела, Посилання, Зовнішні посилання, Література, Додаткова література, Бібліографія, Джерела та література, Література та джерела, Див. також, Дивіться також, References, Notes, Footnotes, Citations, Sources, Bibliography, Further reading, External links, See also, Notes and references, Works cited.

### Limitations

- A footnote in a paragraph does not mean the source is reliable or that it supports the text.
- The wikitext parsing is simplified. Nested or unusual templates can throw the count off.
- Only templates the tool knows keep their text: `{{lang}}`, `{{convert}}`, `{{ill}}`, `{{nowrap}}` and a few others. Any other template is dropped together with the text it prints.
- The lead is often cited less on purpose (WP:LEADCITE), so flagged lead paragraphs need judgment.
- Markdown code blocks count as paragraphs.
- The "Open in Wikipedia" link jumps to the paragraph with a text fragment (`#:~:text=`). When the browser does not support it or the text does not match, the page opens at the start of the section.
- Thai, Lao, Khmer and Burmese are written without spaces between words, so word counts for them are unreliable.

### License

MIT, see [LICENSE](LICENSE). The Manrope and Source Serif 4 fonts in `docs/fonts/` are under the SIL Open Font License 1.1; the licence texts sit next to the fonts.
