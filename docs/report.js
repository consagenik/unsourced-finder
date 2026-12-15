// Pure helpers for the web page's report: no DOM, so node tests can import them.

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
