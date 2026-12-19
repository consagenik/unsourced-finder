# unsourced-finder

English · [Українська](README.uk.md)

![The Unsourced Finder page: the article title field and examples](docs/screenshot.webp)

Finds paragraphs without citations in an article. It reads Wikipedia articles (wikitext) and Markdown. It is a tool for reviewers and editors: it shows which paragraphs to check first. Whether the claims are true is still for a person to decide.

## Web page

The page: https://consagenik.github.io/unsourced-finder/docs/

A finished report opens from a single link, for example [the report for the article «Київ»](https://consagenik.github.io/unsourced-finder/docs/?wiki=uk&page=%D0%9A%D0%B8%D1%97%D0%B2). Put your own values in `wiki` (the language edition) and `page` (the article title). An article from outside Wikipedia can be pasted on the page as text.

The top row of the report shows when the article was checked and which revision was read. A report link always opens the current version of the article, so the numbers may differ a week later. The word threshold can be changed in the report itself, and the link then gets `min=`, for example `&min=60`. The buttons next to the title copy the report link or the report itself, a wikitext list for the article's talk page that quotes each paragraph from the list in full. The button at the end of the list copies the same report. The "All paragraphs" switch above the list shows every counted paragraph in article order, marked by its status, and the link then gets `view=full`.

The page takes its interface language from the `ui=` parameter (`uk` or `en`), then from your last choice, and failing that from the browser's languages. A report link always carries `ui=`. A Wikipedia that is not in the list can be picked with "Other…" and the code from its address, such as `be`. In "Your own text" mode you can open or drop a `.wiki`, `.md` or `.txt` file. While you type a title the page suggests articles, and when no article has that title it offers similar ones.

## Command line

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

## How it counts

- A paragraph is a run of text lines with no blank line between them. Headings, list items, tables, infoboxes, files and categories are not paragraphs.
- The percent is paragraphs with a citation divided by all counted paragraphs, short ones included.
- A paragraph is listed when it has more than 40 words (or the `--min-words` value) and no citation. A paragraph of exactly 40 words is not listed.
- Citations in wikitext: `<ref>…</ref>`, `<ref name="…" />` and the templates `{{sfn}}`, `{{sfnp}}`, `{{sfnm}}`, `{{harv}}`, `{{harvnb}}`, `{{harvp}}`, `{{r}}`. In Markdown: `[1]` and footnotes `[^1]`.
- `{{efn}}`, plain links and reference-style links such as `[text][1]` do not count. Citation needed tags (`{{citation needed}}`, `{{cn}}`, `{{fact}}`, `{{Джерело?}}`, `{{Потрібне джерело}}`) are not citations either; they are counted separately.
- Service sections are skipped with their subsections: Примітки, Виноски, Джерела, Посилання, Зовнішні посилання, Література, Додаткова література, Бібліографія, Джерела та література, Література та джерела, Див. також, Дивіться також, References, Notes, Footnotes, Citations, Sources, Bibliography, Further reading, External links, See also, Notes and references, Works cited.

## Limitations

- A footnote in a paragraph does not mean the source is reliable or that it supports the text.
- The wikitext parsing is simplified. Nested or unusual templates can throw the count off.
- Only templates the tool knows keep their text: `{{lang}}`, `{{convert}}`, `{{ill}}`, `{{nowrap}}` and a few others. Any other template is dropped together with the text it prints.
- The lead is often cited less on purpose (WP:LEADCITE), so flagged lead paragraphs need judgment.
- Markdown code blocks count as paragraphs.
- The "Open in Wikipedia" link jumps to the paragraph with a text fragment (`#:~:text=`). When the browser does not support it or the text does not match, the page opens at the start of the section.
- Thai, Lao, Khmer and Burmese are written without spaces between words, so word counts for them are unreliable.

## License

MIT, see [LICENSE](LICENSE). The Manrope font in `docs/fonts/` is under the SIL Open Font License 1.1; the licence text sits next to the font.
