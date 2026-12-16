# unsourced-finder

Finds paragraphs without citations in an article (Wikipedia wikitext or Markdown) so reviewers know what to check first. Pure JavaScript ES modules, Node 20+, zero dependencies, no build step.

## Gates
- `node --test`: all green.
- `for f in examples/*.wiki examples/*.md; do node src/cli.js "$f" | diff - "${f%.*}.expected.txt" && echo "OK $f"; done`: three OK lines.

## Rules
- `src/analyze.js` never touches fs, process or network: a browser page imports the same core.
- Copy shown to users is humanized (humanize-ai-writing skill).
- Expected reports in `examples/` come from hand counts, never from captured tool output.

## Structure
- `src/analyze.js`: core, `analyze(text, { format, minWords = 40 })`.
- `src/cli.js`: `node src/cli.js <file> [--min-words N] [--json]`.
- `src/wikipedia.js`: `fetchArticle`, `randomTitles`, `searchTitles`, `suggestTitles` for the Wikipedia API, browser-safe.
- `docs/report.js`: pure helpers for the page (URL query, threshold parsing, talk-page text), tested in node.
- `examples/`: sample inputs next to their exact expected CLI output.
- `test/`: `node:test` suites; `test/fixtures/` holds CLI edge-case files.
- `docs/`: the web page (`index.html` with inline CSS, `app.js`), no libraries, no build.

## Pages
- GitHub Pages publishes the whole repo from the root of main: the page is at `/docs/` and `docs/app.js` imports `../src/analyze.js`. Never copy the core into `docs/`; no `.nojekyll` (README renders as the site root).
- Local: `python3 -m http.server 8765 --bind 127.0.0.1` from the repo root, then open http://127.0.0.1:8765/docs/.
