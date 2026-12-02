#!/usr/bin/env node
// Checks a sample folder against sample-format.md and against its description folder: the sample is closed under the
// description's references, keeps its tenancy paths, holds no secret column and no unclassified one. No dependencies:
// Node 18 or later. Reads both folders only; writes nothing and sends nothing.
//
// node check-sample.mjs <description folder> <sample folder>
// --fixture skips the git working tree check, and only for a sample folder inside this plugin's own tests/samples (its test
// samples live in its repository); anywhere else it is refused.
//
// Exit codes: 0 no problems, 1 problems (listed as "file: message"), 2 wrong use.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDescription } from '../validate-description/description.mjs';

const all = process.argv.slice(2);
const fixture = all.includes('--fixture');
const args = all.filter((a) => a !== '--fixture');
if (args.length !== 2 || args.some((a) => a.startsWith('--'))) {
  console.error('Use: node check-sample.mjs <description folder> <sample folder>');
  process.exit(2);
}
const [descriptionRoot, sampleRoot] = args;
const fixturesRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'tests', 'samples');
if (fixture && !resolve(args[1] ?? '').startsWith(fixturesRoot + sep)) {
  console.error('--fixture is only for the plugin\'s own test samples (tests/samples).');
  process.exit(2);
}
for (const folder of args) {
  if (!existsSync(folder) || !statSync(folder).isDirectory()) {
    console.error(`Not a folder: ${folder}`);
    process.exit(2);
  }
}

const problems = [];
const fail = (file, message) => problems.push(`${file}: ${message}`);

// 1. The description first: a sample of a broken description proves nothing.
const { problems: descriptionProblems, model } = checkDescription(descriptionRoot);
if (descriptionProblems.length > 0) {
  console.log(descriptionProblems.map((p) => `description ${p}`).join('\n'));
  console.log(`\nThe description has ${descriptionProblems.length} problem(s); fix them before checking the sample.`);
  process.exit(1);
}

// 2. The folder: outside every git working tree, manifest.json and <table>.json only.
for (let dir = resolve(sampleRoot); !fixture; dir = dirname(dir)) {
  if (existsSync(join(dir, '.git'))) {
    fail('.', `the sample folder is inside the git working tree ${dir}; move it outside every working tree`);
    break;
  }
  if (dirname(dir) === dir) break;
}
const files = readdirSync(sampleRoot).sort();
for (const f of files) if (f !== 'manifest.json' && !f.endsWith('.json')) fail(f, 'not part of a sample (manifest.json and <table>.json only)');

function readJson(file) {
  try {
    return JSON.parse(readFileSync(join(sampleRoot, file), 'utf8'));
  } catch (error) {
    fail(file, existsSync(join(sampleRoot, file)) ? `not valid JSON (${error.message})` : 'missing');
    return undefined;
  }
}

// 3. The manifest.
const manifest = readJson('manifest.json');
const moduleTables = [...model.tables].filter(([, t]) => t.module).map(([n]) => n);
if (manifest !== undefined) {
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) fail('manifest.json', 'must be an object');
  else {
    if (manifest.format !== 1) fail('manifest.json', '"format" must be 1');
    if (manifest.source !== model.source) fail('manifest.json', `"source" is ${JSON.stringify(manifest.source)}, the description's is "${model.source}"`);
    if (typeof manifest.taken !== 'string' || Number.isNaN(Date.parse(manifest.taken))) fail('manifest.json', '"taken" must be an ISO 8601 moment');
    if (!['database', 'application'].includes(manifest.from)) fail('manifest.json', '"from" must be "database" or "application"');
    if (!Number.isInteger(manifest.seedsPerTable) || manifest.seedsPerTable < 1) fail('manifest.json', '"seedsPerTable" must be a whole number of at least 1');
    if (!['masked', 'kept'].includes(manifest.personal)) fail('manifest.json', '"personal" must be "masked" or "kept"');
    const b = manifest.budget;
    if (!b || !Number.isInteger(b.perTable) || !Number.isInteger(b.total) || b.perTable < 1 || b.total < 1) fail('manifest.json', '"budget" must have whole numbers "perTable" and "total"');
    for (const key of ['cut', 'dropped']) if (manifest[key] !== undefined && !Array.isArray(manifest[key])) fail('manifest.json', `"${key}" must be a list`);
    if (!manifest.tables || typeof manifest.tables !== 'object') fail('manifest.json', '"tables" is missing');
    else {
      for (const n of moduleTables) if (!(n in manifest.tables)) fail('manifest.json', `"tables" has no entry for ${n}`);
      for (const n of Object.keys(manifest.tables)) if (!moduleTables.includes(n)) fail('manifest.json', `"tables" names ${n}, which is not a table of a module`);
    }
  }
}

// 4. The rows.
const rows = new Map(); // table -> array of rows
// The text placeholders of SKILL.md step 6. A guard rail only: it cannot prove a value is not real.
const placeholder = /^(Person \d+|T\d+|p\d+@example\.invalid|\+000 000 \d+)$/;
for (const f of files.filter((x) => x.endsWith('.json') && x !== 'manifest.json')) {
  const n = f.slice(0, -'.json'.length);
  const t = model.tables.get(n);
  if (!t) {
    fail(f, `${n} is not a table of the description`);
    continue;
  }
  if (!t.module) {
    fail(f, `${n} is a table no module takes; it is never sampled`);
    continue;
  }
  const data = readJson(f);
  if (data === undefined) continue;
  if (!Array.isArray(data) || data.some((r) => r === null || typeof r !== 'object' || Array.isArray(r))) {
    fail(f, 'must be an array of objects');
    continue;
  }
  rows.set(n, data);
}

for (const n of moduleTables) {
  const entry = manifest?.tables?.[n];
  const r = rows.get(n);
  if (!r && !files.includes(`${n}.json`)) {
    if (entry && !entry.reason) fail('manifest.json', `${n} has no file and no "reason"`);
  } else if (r && entry && entry.rows !== r.length) fail('manifest.json', `${n}: "rows" is ${entry.rows}, the file has ${r.length}`);
}

for (const [n, data] of rows) {
  const file = `${n}.json`;
  const { columns } = model.tables.get(n);
  for (const [col, c] of columns) if (!c.data) fail(file, `${n}.${col} is not classified in the description (Data: secret, personal or plain)`);
  const key = model.entities.get(n)?.legacyKey ?? [];
  const seen = new Set();
  data.forEach((row, i) => {
    for (const col of Object.keys(row)) {
      const c = columns.get(col);
      if (!c) fail(file, `row ${i + 1}: ${col} is not a column of ${n}`);
      else if (c.data === 'secret') fail(file, `row ${i + 1}: ${col} is classified secret and must be left out`);
      else if (row[col] !== null && c.data === 'personal' && manifest?.personal === 'masked' && typeof row[col] === 'string' && !placeholder.test(row[col])) {
        fail(file, `row ${i + 1}: ${col} is personal and the sample is masked, but its value does not have a placeholder's shape`);
      } else if (row[col] !== null) {
        // The value rules of sample-format.md, by the inventory's database type. Messages never print a value.
        const type = (c.type ?? '').toLowerCase();
        const v = row[col];
        if (/numeric|decimal|money/.test(type) && (typeof v !== 'string' || !/^-?\d+(\.\d+)?$/.test(v))) fail(file, `row ${i + 1}: ${col} is a decimal (${c.type}) and must be a string of digits`);
        else if (/^(date|timestamp|datetime|time)/.test(type) && (typeof v !== 'string' || (!/^\d{4}-\d{2}-\d{2}/.test(v) && !/^\d{2}:\d{2}/.test(v)))) fail(file, `row ${i + 1}: ${col} is a ${c.type} and must be an ISO 8601 string`);
      }
    }
    if (key.length === 0) return;
    if (key.some((col) => row[col] === undefined || row[col] === null)) {
      fail(file, `row ${i + 1}: the legacy key (${key.join(', ')}) is missing`);
      return;
    }
    const value = JSON.stringify(key.map((col) => row[col]));
    if (seen.has(value)) fail(file, `row ${i + 1}: the legacy key (${key.join(', ')}) repeats an earlier row's`);
    seen.add(value);
  });
}

// The budget the manifest states.
if (Number.isInteger(manifest?.budget?.perTable) && Number.isInteger(manifest?.budget?.total)) {
  for (const [n, data] of rows) if (data.length > manifest.budget.perTable) fail(`${n}.json`, `${data.length} rows, over the budget of ${manifest.budget.perTable} per table`);
  const total = [...rows.values()].reduce((a, r) => a + r.length, 0);
  if (total > manifest.budget.total) fail('manifest.json', `${total} rows in all, over the budget of ${manifest.budget.total}`);
}

// 5. Closed: every reference resolves inside the sample.
const valuesOf = new Map(); // "table.column" -> Set of JSON values
const values = (table, column) => {
  const id = `${table}.${column}`;
  if (!valuesOf.has(id)) valuesOf.set(id, new Set((rows.get(table) ?? []).map((r) => JSON.stringify(r[column]))));
  return valuesOf.get(id);
};
for (const [n, data] of rows) {
  const file = `${n}.json`;
  const { columns } = model.tables.get(n);
  const path = model.tenancyPaths.get(n) ?? [];
  const tenantColumns = new Set(path.length > 1 ? [...columns].filter(([, c]) => c.reference?.table === path[1]).map(([col]) => col) : []);
  data.forEach((row, i) => {
    // The row's tenant is decided by its references to the path's next table; with several such columns, one must be set.
    if (tenantColumns.size > 0 && [...tenantColumns].every((col) => row[col] === undefined || row[col] === null)) fail(file, `row ${i + 1}: ${[...tenantColumns].join(' and ')} decide${tenantColumns.size > 1 ? '' : 's'} the row's tenant and ${tenantColumns.size > 1 ? 'are all' : 'is'} null`);
    for (const [col, c] of columns) {
      const v = row[col];
      if (v === undefined || v === null) {
        if (!c.nullable && c.data !== 'secret') fail(file, `row ${i + 1}: ${col} is required in the description (Null: no) and is null or missing`);
        continue;
      }
      if (!c.reference) continue;
      const target = model.tables.get(c.reference.table);
      if (!target?.module) continue; // a table no module takes is not followed
      if (!values(c.reference.table, c.reference.column).has(JSON.stringify(v))) fail(file, `row ${i + 1}: ${col} has no row in ${c.reference.table}.${c.reference.column}`);
    }
    for (const g of model.generic.filter((x) => x.table === n)) {
      const type = row[g.typeColumn];
      const id = row[g.idColumn];
      if (type === undefined || type === null || id === undefined || id === null) continue;
      const targetTable = g.targets.get(String(type));
      if (!targetTable) {
        fail(file, `row ${i + 1}: ${g.typeColumn} names no target of the generic reference`);
        continue;
      }
      if (!model.tables.get(targetTable)?.module) continue; // a table no module takes is not followed
      const key = model.entities.get(targetTable)?.legacyKey ?? [];
      if (key.length !== 1) {
        fail(file, `row ${i + 1}: ${g.idColumn} cannot be checked, ${targetTable} has no single-column legacy key`);
        continue;
      }
      if (!values(targetTable, key[0]).has(JSON.stringify(id))) fail(file, `row ${i + 1}: ${g.idColumn} has no row in ${targetTable}`);
    }
  });
}

if (problems.length > 0) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s).`);
  process.exit(1);
}
const total = [...rows.values()].reduce((a, r) => a + r.length, 0);
console.log(`OK: ${rows.size} table(s), ${total} row(s), closed.`);
