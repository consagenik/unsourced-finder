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
- `examples/`: sample inputs next to their exact expected CLI output.
- `test/`: `node:test` suites; `test/fixtures/` holds CLI edge-case files.
