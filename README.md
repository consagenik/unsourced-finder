# unsourced-finder

[Українська](#українська) · [English](#english)

## Українська

Шукає в статті абзаци без джерел. Читає статті Вікіпедії (вікірозмітку) і тексти в Markdown. Інструмент для рецензентів і редакторів: він показує, з яких абзаців варто почати перевірку. Чи правдиві самі твердження, вирішує людина.

### Сторінка

Сторінка: https://consagenik.github.io/unsourced-finder/docs/

Готовий звіт відкривається одним посиланням, наприклад [звіт для статті «Київ»](https://consagenik.github.io/unsourced-finder/docs/?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2). У параметрах `wiki` (мовний розділ) і `page` (назва статті) можна вказати свої значення. Статтю не з Вікіпедії можна вставити на сторінці як текст.

### Командний рядок

Потрібен Node.js 20 або новіший, залежностей немає.

```sh
node src/cli.js examples/gaps.wiki                  # звіт українською
node src/cli.js examples/gaps.wiki --min-words 60   # інший поріг слів
node src/cli.js examples/notes.md --json            # результат у JSON
node --test                                         # тести
```

Формат визначається за розширенням (`.wiki`, `.wikitext`, `.md`, `.markdown`), для інших файлів за вмістом.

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
- Шаблони, які виводять текст (`{{convert}}`, `{{lang}}`), викидаються, тож їхній текст не входить ні в кількість слів, ні в уривки.
- Вступ статті часто навмисно має менше приміток (WP:LEADCITE), тому позначені абзаци вступу варто оцінювати окремо.
- Блоки коду в Markdown рахуються як абзаци.
- Посилання «Відкрити у Вікіпедії» веде до абзацу через текстовий фрагмент (`#:~:text=`). Якщо браузер його не підтримує або текст не збігся, сторінка відкриється на початку розділу.

### Ліцензія

MIT, див. [LICENSE](LICENSE).

## English

Finds paragraphs without citations in an article. It reads Wikipedia articles (wikitext) and Markdown. It is a tool for reviewers and editors: it shows which paragraphs to check first. Whether the claims are true is still for a person to decide.

### Web page

The page: https://consagenik.github.io/unsourced-finder/docs/

A finished report opens from a single link, for example [the report for the article «Київ»](https://consagenik.github.io/unsourced-finder/docs/?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2). Put your own values in `wiki` (the language edition) and `page` (the article title). An article from outside Wikipedia can be pasted on the page as text.

### Command line

Needs Node.js 20 or newer, no dependencies.

```sh
node src/cli.js examples/gaps.wiki                  # report (in Ukrainian)
node src/cli.js examples/gaps.wiki --min-words 60   # a different word limit
node src/cli.js examples/notes.md --json            # result as JSON
node --test                                         # tests
```

The format comes from the extension (`.wiki`, `.wikitext`, `.md`, `.markdown`); other files are detected by their content.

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
- Templates that print text, such as `{{convert}}` or `{{lang}}`, are dropped, so their text is missing from word counts and excerpts.
- The lead is often cited less on purpose (WP:LEADCITE), so flagged lead paragraphs need judgment.
- Markdown code blocks count as paragraphs.
- The "Open in Wikipedia" link jumps to the paragraph with a text fragment (`#:~:text=`). When the browser does not support it or the text does not match, the page opens at the start of the section.

### License

MIT, see [LICENSE](LICENSE).
