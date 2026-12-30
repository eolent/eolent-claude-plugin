// The parts that the description format and the design format (../design-app/design-format.md) have in common:
// reading Markdown sections and tables, requirement ids, the build order and the questions. Used by description.mjs and
// ../design-app/check-design.mjs. No dependencies: Node 18 or later. `fail` is (line, message) => void; line 0 is the whole file.

// The lines of a "## Heading" section (up to the next "## " heading), with their 1-based line numbers.
export function section(lines, heading) {
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return null;
  const out = [];
  for (let i = start + 1; i < lines.length && !/^## /.test(lines[i]); i += 1) out.push({ text: lines[i], line: i + 1 });
  return { line: start + 1, lines: out };
}

const cells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const isSeparator = (row) => /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/.test(row.trim());

// The first Markdown table in a list of {text, line}: its header cells and rows ({cells, line}).
export function table(entries) {
  const at = entries.findIndex((e) => e.text.trim().startsWith('|'));
  if (at < 0 || at + 1 >= entries.length || !isSeparator(entries[at + 1].text)) return null;
  const rows = [];
  for (let i = at + 2; i < entries.length && entries[i].text.trim().startsWith('|'); i += 1) rows.push({ cells: cells(entries[i].text), line: entries[i].line });
  return { header: cells(entries[at].text), line: entries[at].line, rows };
}

export const list = (cell) => (cell.trim() === '-' ? [] : cell.split(',').map((s) => s.trim()).filter(Boolean));
export const sameHeader = (header, expected) => expected.every((name, i) => header[i] === name);

// "## Build order": a numbered list that names every module of `modules` (Map(name -> { needs })) once, none before one it needs.
// `unknown` says why a name that is not in `modules` does not belong there.
export function checkBuildOrder(readme, modules, fail, unknown = () => 'which is not a module') {
  const orderSection = section(readme, '## Build order');
  if (!orderSection) {
    fail(0, 'the section "## Build order" is missing');
    return [];
  }
  const items = orderSection.lines.filter((e) => /^\d+\.\s/.test(e.text.trim()));
  const buildOrder = items.map((e) => ({ name: e.text.trim().replace(/^\d+\.\s+/, '').trim(), line: e.line }));
  const seen = new Set();
  for (const { name, line } of buildOrder) {
    if (!modules.has(name)) fail(line, `the build order names ${name}, ${unknown(name)}`);
    else if (seen.has(name)) fail(line, `the build order names ${name} twice`);
    else for (const need of modules.get(name).needs) if (modules.has(need) && !seen.has(need)) fail(line, `${name} comes before ${need}, which it needs`);
    seen.add(name);
  }
  for (const name of modules.keys()) if (!seen.has(name)) fail(orderSection.line, `the build order does not name ${name}`);
  return buildOrder.map((b) => b.name);
}

// The requirements "- **O1.** ..." of a PRD: Map(id -> line). An id has the module's letter and is unique.
export function requirementIds(prd, letter, fail) {
  const ids = new Map();
  // No pattern is built from the letter: an invalid letter (already reported) must not break or change the match.
  prd.forEach((text, i) => {
    const found = /^- \*\*([A-Z]{1,3})(\d+)\.\*\*/.exec(text.trim());
    if (!found) return;
    const id = found[1] + found[2];
    if (found[1] !== letter) fail(i + 1, `the requirement ${id} does not have the module's letter ${letter}`);
    else if (ids.has(id)) fail(i + 1, `the requirement ${id} is also on line ${ids.get(id)}`);
    else ids.set(id, i + 1);
  });
  if (ids.size === 0) fail(0, `no requirements ("- **${letter}1.** ...")`);
  return ids;
}

// questions.md: "### Q1" ... numbered without gaps, or the line "No questions."; with forBuild, each has its "**Answer:** ...".
export function checkQuestions(questions, forBuild, fail) {
  const heads = questions.map((text, i) => ({ text: text.trim(), i })).filter((e) => /^### /.test(e.text));
  if (heads.length === 0 && !questions.some((l) => l.trim() === 'No questions.')) fail(0, 'no "### Q1" questions and no line "No questions."');
  heads.forEach(({ text, i }, k) => {
    const m = /^### Q(\d+)$/.exec(text);
    if (!m) {
      fail(i + 1, `the heading "${text}" must be "### Q<number>"`);
      return;
    }
    if (Number(m[1]) !== k + 1) fail(i + 1, `expected Q${k + 1}: questions are numbered from 1 without gaps`);
    const end = k + 1 < heads.length ? heads[k + 1].i : questions.length;
    const answered = questions.slice(i + 1, end).some((l) => /^\*\*Answer:\*\*\s*\S/.test(l.trim()));
    if (forBuild && !answered) fail(i + 1, `Q${m[1]} has no answer ("**Answer:** ...")`);
  });
}
