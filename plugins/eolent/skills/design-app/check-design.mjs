#!/usr/bin/env node
// Checks a design folder against the parts of the design format marked "(checked)" (design-format.md).
// No dependencies: Node 18 or later. Reads the folder only; writes nothing and sends nothing.
//
// node check-design.mjs <design folder>               while designing: open questions and unconfirmed assumptions are allowed
// node check-design.mjs <design folder> --for-build   before building: every question answered, every assumption confirmed
//
// Exit codes: 0 no problems (warnings may be listed), 1 problems (listed as "file:line: message"), 2 wrong use.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkBuildOrder, checkQuestions, list, requirementIds, sameHeader, section, table } from '../validate-description/markdown.mjs';

const args = process.argv.slice(2);
const forBuild = args.includes('--for-build');
const positional = args.filter((a) => !a.startsWith('--'));
if (positional.length !== 1 || args.some((a) => a.startsWith('--') && a !== '--for-build')) {
  console.error('Use: node check-design.mjs <design folder> [--for-build]');
  process.exit(2);
}
const root = positional[0];
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`Not a folder: ${root}`);
  process.exit(2);
}

const problems = [];
const warnings = [];
const at = (file, line, message) => `${file}${line ? `:${line}` : ''}: ${message}`;
const fail = (file, line, message) => problems.push(at(file, line, message));
const warn = (file, line, message) => warnings.push(at(file, line, message));
const failIn = (file) => (line, message) => fail(file, line, message);

function read(file) {
  const path = join(root, file);
  if (!existsSync(path)) {
    fail(file, 0, 'missing');
    return null;
  }
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n').split('\n');
}

const pascal = /^[A-Z][A-Za-z0-9]*$/;
const isAssumed = (value) => value === 'assumed' || value === 'assumed, confirmed';
const subjects = ['Written down', 'Limits', 'Refusing', "Changing one's mind", 'Silence', 'Only some', 'Money', 'Lists and numbers', 'The end'];
const limits = { modules: 3, entities: 8, requirements: 20 };

// ---- README.md
const readme = read('README.md');
const modules = new Map(); // name -> { letter, needs, first, line }
const addOns = new Set();
let cases = 0;
if (readme) {
  if (readme[0]?.trim() !== 'Design format: 1') fail('README.md', 1, 'the first line must be "Design format: 1"');

  const application = section(readme, '## The application');
  if (!application) fail('README.md', 0, 'the section "## The application" is missing');
  else {
    for (const [key, pattern, shape] of [
      ['Name', /^Name: [A-Z][A-Za-z0-9]*$/, 'Name: <one PascalCase word>'],
      ['Organisations', /^Organisations: (one|several)$/, 'Organisations: one" or "Organisations: several'],
      ['Sign-in', /^Sign-in: \S/, 'Sign-in: <how people sign in>'],
    ]) {
      const found = application.lines.find((e) => e.text.trim().startsWith(`${key}:`));
      if (!found || !pattern.test(found.text.trim())) fail('README.md', found?.line ?? application.line, `the line "${shape}" is missing or has another shape`);
    }
  }

  const casesSection = section(readme, '## Cases');
  if (!casesSection) fail('README.md', 0, 'the section "## Cases" is missing');
  else {
    const items = casesSection.lines.map((e) => ({ n: /^ {0,3}(\d+)\.\s+\S/.exec(e.text)?.[1], line: e.line })).filter((e) => e.n);
    items.forEach(({ n, line }, k) => {
      if (Number(n) !== k + 1) fail('README.md', line, `expected case ${k + 1}: cases are numbered from 1 without gaps`);
    });
    cases = items.length;
    if (cases === 0) fail('README.md', casesSection.line, 'no cases ("1. ...")');
    else if (cases < 3) warn('README.md', casesSection.line, `${cases} case(s): the last one, one that went wrong and a rare one are three`);
  }

  const askedSection = section(readme, '## Asked');
  const askedTable = askedSection && table(askedSection.lines);
  if (!askedSection) fail('README.md', 0, 'the section "## Asked" is missing');
  else if (!askedTable || !sameHeader(askedTable.header, ['Subject', 'Answer'])) fail('README.md', askedSection.line, 'the table of "## Asked" must have the columns | Subject | Answer |');
  else {
    const answers = new Map(askedTable.rows.map(({ cells: c, line }) => [c[0], { answer: (c[1] ?? '').trim(), line }]));
    for (const subject of subjects) {
      const row = answers.get(subject);
      if (!row) fail('README.md', askedSection.line, `"## Asked" has no row for the subject "${subject}"`);
      else if (!row.answer || row.answer === '-') fail('README.md', row.line, `the subject "${subject}" has no answer (what the user said, "does not apply" with the reason, or the open question)`);
    }
  }

  const addOnsSection = section(readme, '## Add-ons');
  if (!addOnsSection) fail('README.md', 0, 'the section "## Add-ons" is missing ("- none" when no add-on is used)');
  else if (!addOnsSection.lines.some((e) => e.text.trim() === '- none')) {
    const t = table(addOnsSection.lines);
    if (!t || !sameHeader(t.header, ['Add-on', 'Covers', 'Does not cover'])) fail('README.md', addOnsSection.line, 'the add-ons table must have the columns | Add-on | Covers | Does not cover | (or the section holds "- none")');
    else {
      for (const { cells: c, line } of t.rows) {
        if (!pascal.test(c[0] ?? '')) fail('README.md', line, `the add-on's name "${c[0]}" is not one PascalCase word`);
        else addOns.add(c[0]);
        if (!(c[1] ?? '').trim() || !(c[2] ?? '').trim()) fail('README.md', line, `${c[0]}: say what the add-on covers and what it does not`);
      }
    }
  }

  const modulesSection = section(readme, '## Modules');
  const t = modulesSection && table(modulesSection.lines);
  if (!modulesSection) fail('README.md', 0, 'the section "## Modules" is missing');
  else if (!t || !sameHeader(t.header, ['Module', 'Letter', 'Needs', 'First version', 'What it is for'])) {
    fail('README.md', modulesSection.line, 'the modules table must have the columns | Module | Letter | Needs | First version | What it is for |');
  } else {
    const letters = new Map();
    for (const { cells: c, line } of t.rows) {
      const [name, letter, needs, first, purpose] = c;
      if (!pascal.test(name ?? '')) {
        fail('README.md', line, `the module name "${name}" is not one PascalCase word`);
        continue;
      }
      if (modules.has(name) || addOns.has(name)) fail('README.md', line, `the name ${name} is used twice`);
      if (!/^[A-Z]{1,3}$/.test(letter ?? '')) fail('README.md', line, `${name}: the letter "${letter}" must be one to three capital letters`);
      else if (letters.has(letter)) fail('README.md', line, `${name}: the letter ${letter} is also the letter of ${letters.get(letter)}`);
      else letters.set(letter, name);
      if (!['yes', 'later'].includes(first)) fail('README.md', line, `${name}: "First version" must be yes or later`);
      if (!(purpose ?? '').trim()) fail('README.md', line, `${name}: "What it is for" is empty`);
      modules.set(name, { letter, needs: list(needs ?? ''), first: first === 'yes', line });
    }
    for (const [name, m] of modules) {
      for (const need of m.needs) {
        if (!modules.has(need) && !addOns.has(need)) fail('README.md', m.line, `${name} needs ${need}, which is neither a module nor an add-on of the design`);
        else if (m.first && modules.has(need) && !modules.get(need).first) fail('README.md', m.line, `${name} is in the first version but needs ${need}, which is later`);
      }
    }
  }
  for (const heading of ['## Roles', '## Later']) if (!section(readme, heading)) fail('README.md', 0, `the section "${heading}" is missing`);
}

const firstVersion = new Map([...modules].filter(([, m]) => m.first));
if (readme && firstVersion.size > 0) checkBuildOrder(readme, firstVersion, failIn('README.md'), (name) => (modules.has(name) ? 'which is not in the first version' : 'which is not a module'));
if (readme && modules.size > 0 && firstVersion.size === 0) fail('README.md', 0, 'no module is in the first version');
if (firstVersion.size > limits.modules) warn('README.md', 0, `the first version has ${firstVersion.size} modules (more than ${limits.modules}): what can wait?`);

// ---- prd/ of every module of the first version
const allIds = new Set();
const prds = new Map();
for (const [name, m] of firstVersion) {
  const file = `prd/${name}.md`;
  const prd = read(file);
  if (!prd) continue;
  prds.set(name, prd);
  const ids = requirementIds(prd, m.letter, failIn(file));
  if (ids.size > limits.requirements) warn(file, 0, `${ids.size} requirements (more than ${limits.requirements}): what can wait?`);
  for (const [id, line] of ids) {
    allIds.add(id);
    // A requirement may run over several lines: it ends at the next list item, a heading or an empty line.
    let end = line;
    while (end < prd.length && !/^\s*$|^#|^\s*[-*|]\s?/.test(prd[end])) end += 1;
    const text = prd.slice(line - 1, end).map((l) => l.trim()).join(' ');
    const from = /\(From: ([^()]+)\)$/.exec(text)?.[1].trim();
    if (!from) {
      fail(file, line, `${id} does not end with where it comes from: (From: case 1), (From: answer) or (From: assumed)`);
      continue;
    }
    if (isAssumed(from)) {
      if (forBuild && from === 'assumed') fail(file, line, `${id} is assumed and not confirmed`);
      continue;
    }
    for (const part of from.split(',').map((x) => x.trim())) {
      const n = /^case (\d+)$/.exec(part)?.[1];
      if (n ? Number(n) < 1 || Number(n) > cases : part !== 'answer') fail(file, line, `${id}: "${part}" is neither a case of README.md, "answer" nor "assumed"`);
    }
  }

  // "## Statuses": per entity a table of changes and the line "Final: ...".
  const statuses = section(prd, '## Statuses');
  if (statuses) {
    const heads = statuses.lines.filter((e) => /^### /.test(e.text));
    heads.forEach((head, k) => {
      const entity = head.text.slice(4).trim();
      const until = heads[k + 1]?.line ?? Infinity;
      const body = statuses.lines.filter((e) => e.line > head.line && e.line < until);
      const t = table(body);
      if (!t || !sameHeader(t.header, ['From', 'To', 'Who', 'What happens'])) {
        fail(file, head.line, `${entity}: the statuses table must have the columns | From | To | Who | What happens |`);
        return;
      }
      const final = new Set(list(body.map((e) => /^Final:\s*(.+)$/.exec(e.text.trim())?.[1]).find(Boolean) ?? '-'));
      const left = new Set(t.rows.map((r) => r.cells[0]));
      for (const to of new Set(t.rows.map((r) => r.cells[1]))) if (!left.has(to) && !final.has(to)) warn(file, head.line, `${entity}: nothing leads out of the status ${to}, and it is not in "Final:"`);
    });
  }
}

// ---- erd/ of every module of the first version
const entityOwner = new Map(); // entity -> module
const erds = [];
for (const [name, m] of firstVersion) {
  const file = `erd/${name}.md`;
  const erd = read(file);
  if (!erd) continue;
  const headings = erd.map((text, i) => ({ text, i })).filter((e) => /^### /.test(e.text));
  if (headings.length === 0) fail(file, 0, 'no entities ("### <Entity>")');
  headings.forEach(({ text, i }, k) => {
    const entity = text.slice(4).trim();
    const end = headings[k + 1]?.i ?? erd.length;
    const body = [];
    for (let j = i + 1; j < end && !/^## /.test(erd[j]); j += 1) body.push({ text: erd[j], line: j + 1 });
    if (!pascal.test(entity)) fail(file, i + 1, `the entity name "${entity}" is not one PascalCase word`);
    if (entityOwner.has(entity)) fail(file, i + 1, `the entity ${entity} is also in ${entityOwner.get(entity)}`);
    else entityOwner.set(entity, name);
    erds.push({ file, name, needs: m.needs, entity, line: i + 1, body });
  });
}
if (entityOwner.size > limits.entities) warn('README.md', 0, `the first version has ${entityOwner.size} entities (more than ${limits.entities}): what can wait?`);

for (const { file, name, needs, entity, line, body } of erds) {
  for (const [key, pattern, shape] of [
    ['One record is', /^One record is: \S/, 'One record is: ...'],
    ['Example', /^Example: \S/, 'Example: ...'],
    ['Delete', /^Delete: (undoable|for good|never)\b/, 'Delete: undoable", "Delete: for good" or "Delete: never'],
  ]) {
    const found = body.find((e) => e.text.trim().startsWith(`${key}:`));
    if (!found || !pattern.test(found.text.trim())) fail(file, found?.line ?? line, `${entity}: the line "${shape}" is missing or has another shape`);
  }
  const t = table(body);
  if (!t || !sameHeader(t.header, ['Field', 'Type', 'Required', 'Why'])) {
    fail(file, line, `${entity}: the fields table must start with the columns | Field | Type | Required | Why |`);
    continue;
  }
  if (t.rows.length === 0) fail(file, t.line, `${entity}: the fields table has no rows`);
  let needed = false;
  for (const { cells: c, line: at } of t.rows) {
    const [field, type, required, why] = c.map((x) => (x ?? '').trim());
    if (!field || !type) fail(file, at, `${entity}: a field has no name or no type`);
    if (!['yes', 'no'].includes(required)) fail(file, at, `${entity}.${field}: "Required" must be yes or no`);
    if (!why || why === '-') fail(file, at, `${entity}.${field}: "Why" is empty (the requirements that need the field, or "assumed")`);
    else if (isAssumed(why)) {
      if (forBuild && why === 'assumed') fail(file, at, `${entity}.${field} is assumed and not confirmed`);
    } else {
      needed = true;
      for (const id of list(why)) if (!allIds.has(id)) fail(file, at, `${entity}.${field}: ${id} is not a requirement of the design`);
    }
    if (/^reference\b/i.test(type ?? '')) {
      const target = /^reference to (?:a user|([A-Z][A-Za-z0-9]*)(?: of ([A-Z][A-Za-z0-9]*))?)$/.exec(type);
      if (!target) fail(file, at, `${entity}.${field}: a reference is "reference to <Entity>", "reference to <Entity> of <Add-on>" or "reference to a user"`);
      else if (target[2]) {
        if (!addOns.has(target[2])) fail(file, at, `${entity}.${field}: ${target[2]} is not an add-on of the design`);
      } else if (target[1]) {
        const owner = entityOwner.get(target[1]);
        if (!owner) fail(file, at, `${entity}.${field}: ${target[1]} is an entity of no data design of the first version`);
        else if (owner !== name && !needs.includes(owner)) fail(file, at, `${entity}.${field}: ${target[1]} belongs to ${owner}, which ${name} does not list under "Needs"`);
        // A reference to the same entity says how the chain behaves: nobody can guess it from the type.
        else if (target[1] === entity && !body.some((e) => e.text.trim().length > `${entity} to ${entity}: `.length && e.text.trim().startsWith(`${entity} to ${entity}: `))) {
          fail(file, at, `${entity}.${field} refers to ${entity} itself: the line "${entity} to ${entity}: ..." is missing (may it be empty, may it go in a circle, what happens on a delete)`);
        }
      }
    }
  }
  if (!needed) warn(file, line, `${entity}: no requirement needs it`);
}

// ---- the other files
const gaps = read('gaps.md');
if (gaps && !gaps.some((l) => /^- \S/.test(l.trim()))) fail('gaps.md', 0, 'no list item ("- none" when there is no gap)');
const questions = read('questions.md');
if (questions) checkQuestions(questions, forBuild, failIn('questions.md'));

if (warnings.length > 0) console.log(`${warnings.map((w) => `Warning: ${w}`).join('\n')}\n`);
if (problems.length > 0) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: ${firstVersion.size} module(s) and ${entityOwner.size} entities in the first version${forBuild ? ', every question answered and every assumption confirmed' : ''}.`);
