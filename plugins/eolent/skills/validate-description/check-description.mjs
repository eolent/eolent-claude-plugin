#!/usr/bin/env node
// Checks a description folder against the parts of the description format marked "(checked)"
// (../rebuild-from-description/description-format.md). No dependencies: Node 18 or later. Reads the folder only;
// writes nothing and sends nothing.
//
// node check-description.mjs <description folder>               the describer's check: questions may be unanswered
// node check-description.mjs <description folder> --for-build   the builder's check: every question has an answer
//
// Exit codes: 0 no problems, 1 problems (listed as "file:line: message"), 2 wrong use.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const forBuild = args.includes('--for-build');
const positional = args.filter((a) => !a.startsWith('--'));
if (positional.length !== 1 || args.some((a) => a.startsWith('--') && a !== '--for-build')) {
  console.error('Use: node check-description.mjs <description folder> [--for-build]');
  process.exit(2);
}
const root = positional[0];
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`Not a folder: ${root}`);
  process.exit(2);
}

const problems = [];
const fail = (file, line, message) => problems.push(`${file}${line ? `:${line}` : ''}: ${message}`);

function read(file) {
  const path = join(root, file);
  if (!existsSync(path)) {
    fail(file, 0, 'missing');
    return null;
  }
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n').split('\n');
}

// The lines of a "## Heading" section (up to the next "## " heading), with their 1-based line numbers.
function section(lines, heading) {
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return null;
  const out = [];
  for (let i = start + 1; i < lines.length && !/^## /.test(lines[i]); i += 1) out.push({ text: lines[i], line: i + 1 });
  return { line: start + 1, lines: out };
}

const cells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const isSeparator = (row) => /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/.test(row.trim());

// The first Markdown table in a list of {text, line}: its header cells and rows ({cells, line}).
function table(entries) {
  const at = entries.findIndex((e) => e.text.trim().startsWith('|'));
  if (at < 0 || at + 1 >= entries.length || !isSeparator(entries[at + 1].text)) return null;
  const rows = [];
  for (let i = at + 2; i < entries.length && entries[i].text.trim().startsWith('|'); i += 1) rows.push({ cells: cells(entries[i].text), line: entries[i].line });
  return { header: cells(entries[at].text), line: entries[at].line, rows };
}

const tableName = (cell) => {
  const m = /^`([^`]+)`$/.exec(cell.trim());
  return m ? m[1] : null;
};
const list = (cell) => (cell.trim() === '-' ? [] : cell.split(',').map((s) => s.trim()).filter(Boolean));
const sameHeader = (header, expected) => expected.every((name, i) => header[i] === name);

// ---- README.md
const readme = read('README.md');
const modules = new Map(); // name -> { letter, needs, tables, line }
const tableOwner = new Map(); // table -> module
let buildOrder = [];
if (readme) {
  if (readme[0]?.trim() !== 'Description format: 1') fail('README.md', 1, 'the first line must be "Description format: 1"');

  const declaration = section(readme, '## Declaration');
  if (!declaration) fail('README.md', 0, 'the section "## Declaration" is missing');
  else {
    const source = declaration.lines.find((e) => /^Source:/.test(e.text.trim()));
    if (!source) fail('README.md', declaration.line, 'the declaration has no line "Source: <short name>"');
    else if (!/^Source: [a-z][a-z0-9-]*$/.test(source.text.trim())) fail('README.md', source.line, 'the short name must be lower case letters, digits and hyphens, starting with a letter ("Source: shop")');
  }

  const modulesSection = section(readme, '## Modules');
  const modulesTable = modulesSection && table(modulesSection.lines);
  if (!modulesSection) fail('README.md', 0, 'the section "## Modules" is missing');
  else if (!modulesTable || !sameHeader(modulesTable.header, ['Module', 'Letter', 'Needs', 'Tables', 'Why on its own'])) {
    fail('README.md', modulesSection.line, 'the modules table must have the columns | Module | Letter | Needs | Tables | Why on its own |');
  } else {
    const letters = new Map();
    for (const { cells: c, line } of modulesTable.rows) {
      const [name, letter, needs, tables] = c;
      if (!/^[A-Z][A-Za-z0-9]*$/.test(name ?? '')) {
        fail('README.md', line, `the module name "${name}" is not one PascalCase word`);
        continue;
      }
      if (modules.has(name)) fail('README.md', line, `the module ${name} is listed twice`);
      if (!/^[A-Z]{1,3}$/.test(letter ?? '')) fail('README.md', line, `${name}: the letter "${letter}" must be one to three capital letters`);
      else if (letters.has(letter)) fail('README.md', line, `${name}: the letter ${letter} is also the letter of ${letters.get(letter)}`);
      else letters.set(letter, name);
      const own = [];
      for (const t of list(tables ?? '')) {
        const n = tableName(t);
        if (!n) fail('README.md', line, `${name}: the table ${t} must be written in backticks`);
        else if (tableOwner.has(n)) fail('README.md', line, `the table ${n} belongs to ${tableOwner.get(n)} and ${name}`);
        else {
          tableOwner.set(n, name);
          own.push(n);
        }
      }
      if (own.length === 0) fail('README.md', line, `${name}: takes over no table`);
      modules.set(name, { letter, needs: list(needs ?? ''), tables: own, line });
    }
    if (modules.size === 0) fail('README.md', modulesSection.line, 'the modules table has no rows');
    for (const [name, m] of modules) for (const need of m.needs) if (!modules.has(need)) fail('README.md', m.line, `${name} needs ${need}, which is not a module`);
  }

  const orderSection = section(readme, '## Build order');
  if (!orderSection) fail('README.md', 0, 'the section "## Build order" is missing');
  else {
    const items = orderSection.lines.filter((e) => /^\d+\.\s/.test(e.text.trim()));
    buildOrder = items.map((e) => ({ name: e.text.trim().replace(/^\d+\.\s+/, '').trim(), line: e.line }));
    const seen = new Set();
    for (const { name, line } of buildOrder) {
      if (!modules.has(name)) fail('README.md', line, `the build order names ${name}, which is not a module`);
      else if (seen.has(name)) fail('README.md', line, `the build order names ${name} twice`);
      else for (const need of modules.get(name).needs) if (modules.has(need) && !seen.has(need)) fail('README.md', line, `${name} comes before ${need}, which it needs`);
      seen.add(name);
    }
    for (const name of modules.keys()) if (!seen.has(name)) fail('README.md', orderSection.line, `the build order does not name ${name}`);
  }
}

// ---- data/inventory.md
const inventory = read('data/inventory.md');
const moduleTables = new Set();
const noModuleTables = new Set();
if (inventory) {
  // "### " headings are tables, except under "## Database objects" and "## Other programs" (the format's two closing
  // sections, whose headings name triggers, views and programs). Other "## " headings (a describer's grouping) keep them tables.
  const notTables = ['## Database objects', '## Other programs'];
  let noModule = false;
  let inTables = true;
  let sawNoModule = false;
  inventory.forEach((text, i) => {
    const line = i + 1;
    if (/^## /.test(text)) {
      noModule = text.trim() === '## Tables no module takes';
      if (noModule) sawNoModule = true;
      inTables = !notTables.includes(text.trim());
      return;
    }
    const m = /^### (.*)$/.exec(text);
    if (!m || !inTables) return;
    const n = tableName(m[1]);
    if (!n) {
      fail('data/inventory.md', line, `the heading "${m[1].trim()}" must be a table name in backticks`);
      return;
    }
    if (moduleTables.has(n) || noModuleTables.has(n)) fail('data/inventory.md', line, `the table ${n} has two headings`);
    if (noModule) {
      noModuleTables.add(n);
      if (tableOwner.has(n)) fail('data/inventory.md', line, `${n} is under "Tables no module takes" but belongs to ${tableOwner.get(n)}`);
    } else {
      moduleTables.add(n);
      if (readme && !tableOwner.has(n)) fail('data/inventory.md', line, `${n} belongs to no module; put it in a module's tables or under "## Tables no module takes"`);
    }
  });
  if (!sawNoModule) fail('data/inventory.md', 0, 'the section "## Tables no module takes" is missing (it may be empty)');
  for (const [n, owner] of tableOwner) if (!moduleTables.has(n) && !noModuleTables.has(n)) fail('data/inventory.md', 0, `the table ${n} of ${owner} has no "### \`${n}\`" heading`);
}
const allTables = new Set([...moduleTables, ...noModuleTables, ...tableOwner.keys()]);

// ---- data/tenancy.md
const tenancy = read('data/tenancy.md');
const scopes = new Map();
if (tenancy) {
  const s = section(tenancy, '## Tables');
  const t = s && table(s.lines);
  if (!s) fail('data/tenancy.md', 0, 'the section "## Tables" is missing');
  else if (!t || !sameHeader(t.header, ['Table', 'Scope', 'Path to tenant'])) fail('data/tenancy.md', s.line, 'the tables table must have the columns | Table | Scope | Path to tenant |');
  else {
    for (const { cells: c, line } of t.rows) {
      const n = tableName(c[0] ?? '');
      const scope = c[1];
      const path = (c[2] ?? '').trim();
      if (!n) {
        fail('data/tenancy.md', line, `the table "${c[0]}" must be written in backticks`);
        continue;
      }
      if (scopes.has(n)) fail('data/tenancy.md', line, `${n} is listed twice`);
      scopes.set(n, scope);
      if (!allTables.has(n)) fail('data/tenancy.md', line, `${n} is not a table of the inventory`);
      if (!['tenant', 'global', 'none'].includes(scope)) fail('data/tenancy.md', line, `${n}: the scope "${scope}" must be tenant, global or none`);
      else if (scope === 'tenant' && (path === '' || path === '-')) fail('data/tenancy.md', line, `${n}: a tenant-scoped table needs its path to the tenant`);
      else if (scope !== 'tenant' && path !== '-') fail('data/tenancy.md', line, `${n}: a ${scope} table has "-" as its path`);
      if (scope === 'none' && !noModuleTables.has(n)) fail('data/tenancy.md', line, `${n} has the scope none but is not under "Tables no module takes"`);
      if (scope !== 'none' && noModuleTables.has(n)) fail('data/tenancy.md', line, `${n} is under "Tables no module takes", so its scope is none`);
    }
    for (const n of allTables) if (!scopes.has(n)) fail('data/tenancy.md', s.line, `the table ${n} has no row`);
  }
}

// ---- prd/ and erd/ per module
for (const [name, m] of modules) {
  const prdFile = `prd/${name}.md`;
  const prd = read(prdFile);
  if (prd) {
    const ids = new Map();
    // No pattern is built from the letter: an invalid letter (already reported) must not break or change the match.
    prd.forEach((text, i) => {
      const found = /^- \*\*([A-Z]{1,3})(\d+)\.\*\*/.exec(text.trim());
      if (!found) return;
      const id = found[1] + found[2];
      if (found[1] !== m.letter) fail(prdFile, i + 1, `the requirement ${id} does not have the module's letter ${m.letter}`);
      else if (ids.has(id)) fail(prdFile, i + 1, `the requirement ${id} is also on line ${ids.get(id)}`);
      else ids.set(id, i + 1);
    });
    if (ids.size === 0) fail(prdFile, 0, `no requirements ("- **${m.letter}1.** ...")`);
    const s = section(prd, '## Enforced by');
    const t = s && table(s.lines);
    if (!s) fail(prdFile, 0, 'the section "## Enforced by" is missing');
    else if (!t || !sameHeader(t.header, ['Requirement', 'Where'])) fail(prdFile, s.line, 'the Enforced by table must have the columns | Requirement | Where |');
    else {
      const covered = new Set();
      for (const { cells: c, line } of t.rows) {
        const id = (c[0] ?? '').replace(/\*/g, '').replace(/\.$/, '').trim();
        if (!ids.has(id)) fail(prdFile, line, `the Enforced by row ${id} is not a requirement of this file`);
        else if (covered.has(id)) fail(prdFile, line, `${id} has two Enforced by rows`);
        if (!(c[1] ?? '').trim()) fail(prdFile, line, `${id}: "Where" is empty (write "nothing" when nothing enforces it)`);
        covered.add(id);
      }
      for (const [id, line] of ids) if (!covered.has(id)) fail(prdFile, line, `${id} has no Enforced by row`);
    }
  }

  const erdFile = `erd/${name}.md`;
  const erd = read(erdFile);
  if (erd) {
    const sourced = new Set();
    const headings = erd.map((text, i) => ({ text, i })).filter((e) => /^### /.test(e.text));
    if (headings.length === 0) fail(erdFile, 0, 'no entities ("### <Entity>")');
    headings.forEach(({ text, i }, k) => {
      const entity = text.slice(4).trim();
      const end = k + 1 < headings.length ? headings[k + 1].i : erd.length;
      const body = [];
      for (let j = i + 1; j < end && !/^## /.test(erd[j]); j += 1) body.push({ text: erd[j], line: j + 1 });
      if (!/^[A-Z][A-Za-z0-9]*$/.test(entity)) fail(erdFile, i + 1, `the entity name "${entity}" is not one PascalCase word`);
      const sourceLine = body.find((e) => /^Source table:/.test(e.text.trim()));
      const keyLine = body.find((e) => /^Legacy key:/.test(e.text.trim()));
      let isNew = false;
      if (!sourceLine) fail(erdFile, i + 1, `${entity}: the line "Source table: \`table\`" (or "Source table: new") is missing`);
      else {
        const value = sourceLine.text.trim().replace(/^Source table:\s*/, '');
        isNew = value === 'new';
        if (!isNew) {
          const n = tableName(value);
          if (!n) fail(erdFile, sourceLine.line, `${entity}: the source table must be in backticks, or "new"`);
          else if (!m.tables.includes(n)) fail(erdFile, sourceLine.line, `${entity}: the source table ${n} is not a table of ${name}`);
          else sourced.add(n);
        }
      }
      if (!keyLine) fail(erdFile, i + 1, `${entity}: the line "Legacy key: <column>" (or "Legacy key: -") is missing`);
      else {
        const value = keyLine.text.trim().replace(/^Legacy key:\s*/, '');
        if (isNew && value !== '-') fail(erdFile, keyLine.line, `${entity}: a new entity has "Legacy key: -"`);
        if (!isNew && (value === '' || value === '-')) fail(erdFile, keyLine.line, `${entity}: names its source key as its legacy key`);
      }
      const t = table(body);
      if (!t || !sameHeader(t.header, ['Field', 'Type', 'Required', 'Source'])) fail(erdFile, i + 1, `${entity}: the fields table must start with the columns | Field | Type | Required | Source |`);
      else {
        if (t.rows.length === 0) fail(erdFile, t.line, `${entity}: the fields table has no rows`);
        for (const { cells: c, line } of t.rows) if (!(c[3] ?? '').trim() || (c[3] ?? '').trim() === '-') fail(erdFile, line, `${entity}.${c[0]}: the source is empty (a column, "computed from ..." or "new")`);
      }
    });
    for (const n of m.tables) if (!sourced.has(n)) fail(erdFile, 0, `the table ${n} of ${name} is the source of no entity`);
  }
}

// ---- the other files
for (const file of ['cross-cutting.md', 'gaps.md']) {
  const lines = read(file);
  if (lines && lines.join('').trim() === '') fail(file, 0, 'empty');
}

const questions = read('questions.md');
if (questions) {
  const heads = questions.map((text, i) => ({ text: text.trim(), i })).filter((e) => /^### /.test(e.text));
  if (heads.length === 0 && !questions.some((l) => l.trim() === 'No questions.')) fail('questions.md', 0, 'no "### Q1" questions and no line "No questions."');
  heads.forEach(({ text, i }, k) => {
    const m = /^### Q(\d+)$/.exec(text);
    if (!m) {
      fail('questions.md', i + 1, `the heading "${text}" must be "### Q<number>"`);
      return;
    }
    if (Number(m[1]) !== k + 1) fail('questions.md', i + 1, `expected Q${k + 1}: questions are numbered from 1 without gaps`);
    const end = k + 1 < heads.length ? heads[k + 1].i : questions.length;
    const answered = questions.slice(i + 1, end).some((l) => /^\*\*Answer:\*\*\s*\S/.test(l.trim()));
    if (forBuild && !answered) fail('questions.md', i + 1, `Q${m[1]} has no answer ("**Answer:** ...")`);
  });
}

if (problems.length > 0) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: ${modules.size} module(s), ${allTables.size} table(s)${forBuild ? ', every question answered' : ''}.`);
