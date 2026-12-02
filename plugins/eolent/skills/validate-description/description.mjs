// The description format's checks (../rebuild-from-description/description-format.md, the parts marked "(checked)"),
// shared by check-description.mjs and ../export-sample/check-sample.mjs. No dependencies: Node 18 or later.
// Reads the description folder only; writes nothing and sends nothing.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Checks the folder. Returns the problems ("file:line: message") and the model the checks built:
// { source, modules: Map(name -> { letter, needs, tables, line }), tables: Map(name -> { module, scope, columns: Map(name -> { reference, data }) }),
//   tenancyPaths: Map(table -> [tables]), entities: Map(table -> { entity, legacyKey: [columns] }), generic: [{ table, typeColumn, idColumn, targets: Map(value -> table) }] }.
export function checkDescription(root, { forBuild = false } = {}) {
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
  const tableSections = new Map(); // table -> { line, lines: [{ text, line }] }
  const generic = [];
  if (inventory) {
    // "### " headings are tables, except under "## Database objects" and "## Other programs" (the format's two closing
    // sections, whose headings name triggers, views and programs). Other "## " headings (a describer's grouping) keep them tables.
    const notTables = ['## Generic references', '## Database objects', '## Other programs'];
    let noModule = false;
    let inTables = true;
    let sawNoModule = false;
    let current = null;
    inventory.forEach((text, i) => {
      const line = i + 1;
      if (/^##+ /.test(text)) current = null;
      else if (current) current.lines.push({ text, line });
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
      else {
        current = { line, lines: [] };
        tableSections.set(n, current);
      }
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

  // The columns table of each table: | Column | Type | Null | Reference | Data | ... (any order, more columns allowed).
  const columnsOf = new Map(); // table -> Map(column -> { reference: { table, column } | null, data, line })
  for (const [n, sec] of tableSections) {
    const t = table(sec.lines);
    const need = ['Column', 'Type', 'Null', 'Reference', 'Data'];
    if (!t || need.some((h) => !t.header.includes(h))) {
      fail('data/inventory.md', sec.line, `${n}: the columns table must have the columns ${need.join(', ')}`);
      continue;
    }
    const at = Object.fromEntries(need.map((h) => [h, t.header.indexOf(h)]));
    const columns = new Map();
    for (const { cells: c, line } of t.rows) {
      const name = (c[at.Column] ?? '').replace(/`/g, '').trim();
      if (!name) {
        fail('data/inventory.md', line, `${n}: a column has no name`);
        continue;
      }
      if (columns.has(name)) fail('data/inventory.md', line, `${n}.${name} is listed twice`);
      const ref = (c[at.Reference] ?? '').trim();
      let reference = null;
      if (ref) {
        const r = /^`([^`.]+)\.([^`]+)`/.exec(ref);
        if (!r) fail('data/inventory.md', line, `${n}.${name}: the reference must start with \`table.column\``);
        else reference = { table: r[1], column: r[2] };
      }
      const data = (c[at.Data] ?? '').trim();
      if (data && !['secret', 'personal', 'plain'].includes(data)) fail('data/inventory.md', line, `${n}.${name}: Data "${data}" must be secret, personal, plain or empty`);
      const nullCell = (c[at.Null] ?? '').trim().toLowerCase();
      if (!['yes', 'no'].includes(nullCell)) fail('data/inventory.md', line, `${n}.${name}: Null "${(c[at.Null] ?? '').trim()}" must be yes or no`);
      columns.set(name, { reference, data, type: (c[at.Type] ?? '').trim(), nullable: nullCell !== 'no', line });
    }
    if (columns.size === 0) fail('data/inventory.md', sec.line, `${n}: the columns table has no rows`);
    columnsOf.set(n, columns);
  }
  for (const [n, columns] of columnsOf) {
    for (const [name, { reference, line }] of columns) {
      if (!reference) continue;
      if (!columnsOf.has(reference.table)) fail('data/inventory.md', line, `${n}.${name} refers to ${reference.table}, which is not a table of the inventory`);
      else if (!columnsOf.get(reference.table).has(reference.column)) fail('data/inventory.md', line, `${n}.${name} refers to ${reference.table}.${reference.column}, which is not a column of it`);
    }
  }

  // ## Generic references (optional): | Table | Type column | Id column | Targets |, targets "value → `table`".
  if (inventory) {
    const s = section(inventory, '## Generic references');
    if (s) {
      const t = table(s.lines);
      if (!t || !sameHeader(t.header, ['Table', 'Type column', 'Id column', 'Targets'])) fail('data/inventory.md', s.line, 'the generic references table must have the columns | Table | Type column | Id column | Targets |');
      else {
        for (const { cells: c, line } of t.rows) {
          const n = tableName(c[0] ?? '');
          const typeColumn = (c[1] ?? '').replace(/`/g, '').trim();
          const idColumn = (c[2] ?? '').replace(/`/g, '').trim();
          if (!n || !columnsOf.has(n)) {
            fail('data/inventory.md', line, `the generic reference's table ${c[0]} is not a table of the inventory`);
            continue;
          }
          for (const col of [typeColumn, idColumn]) if (!columnsOf.get(n).has(col)) fail('data/inventory.md', line, `${n}.${col} is not a column of ${n}`);
          const targets = new Map();
          for (const pair of (c[3] ?? '').split(',').map((x) => x.trim()).filter(Boolean)) {
            const m = /^(.+?)\s*(?:→|->)\s*`([^`]+)`$/.exec(pair);
            if (!m) fail('data/inventory.md', line, `${n}: the target "${pair}" must be "value → \`table\`"`);
            else if (!columnsOf.has(m[2])) fail('data/inventory.md', line, `${n}: the target ${m[2]} is not a table of the inventory`);
            else targets.set(m[1].trim(), m[2]);
          }
          if (targets.size === 0) fail('data/inventory.md', line, `${n}: the generic reference has no targets`);
          generic.push({ table: n, typeColumn, idColumn, targets, line });
        }
      }
    }
  }

  // ---- data/tenancy.md
  const tenancy = read('data/tenancy.md');
  const scopes = new Map();
  const tenancyPaths = new Map();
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
        if (scope === 'tenant' && path !== '' && path !== '-') {
          // The path's tables, in order; each must refer to the next through a column of the inventory.
          const hops = [...path.matchAll(/`([^`]+)`/g)].map((x) => x[1]);
          if (hops[0] !== n) fail('data/tenancy.md', line, `${n}: the path must start with \`${n}\``);
          for (let k = 0; k + 1 < hops.length; k += 1) {
            const cols = columnsOf.get(hops[k]);
            if (cols && ![...cols.values()].some((col) => col.reference?.table === hops[k + 1])) fail('data/tenancy.md', line, `${n}: ${hops[k]} has no column that refers to ${hops[k + 1]}`);
          }
          tenancyPaths.set(n, hops);
        }
        if (scope === 'none' && !noModuleTables.has(n)) fail('data/tenancy.md', line, `${n} has the scope none but is not under "Tables no module takes"`);
        if (scope !== 'none' && noModuleTables.has(n)) fail('data/tenancy.md', line, `${n} is under "Tables no module takes", so its scope is none`);
      }
      for (const n of allTables) if (!scopes.has(n)) fail('data/tenancy.md', s.line, `the table ${n} has no row`);
    }
  }

  // ---- prd/ and erd/ per module
  const entities = new Map(); // source table -> { entity, legacyKey }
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
        let sourceTable = null;
        if (!sourceLine) fail(erdFile, i + 1, `${entity}: the line "Source table: \`table\`" (or "Source table: new") is missing`);
        else {
          const value = sourceLine.text.trim().replace(/^Source table:\s*/, '');
          isNew = value === 'new';
          if (!isNew) {
            const n = tableName(value);
            if (!n) fail(erdFile, sourceLine.line, `${entity}: the source table must be in backticks, or "new"`);
            else if (!m.tables.includes(n)) fail(erdFile, sourceLine.line, `${entity}: the source table ${n} is not a table of ${name}`);
            else {
              sourced.add(n);
              sourceTable = n;
            }
          }
        }
        if (!keyLine) fail(erdFile, i + 1, `${entity}: the line "Legacy key: <column>" (or "Legacy key: -") is missing`);
        else {
          const value = keyLine.text.trim().replace(/^Legacy key:\s*/, '');
          if (isNew && value !== '-') fail(erdFile, keyLine.line, `${entity}: a new entity has "Legacy key: -"`);
          if (!isNew && (value === '' || value === '-')) fail(erdFile, keyLine.line, `${entity}: names its source key as its legacy key`);
          else if (sourceTable) {
            const key = value.split(',').map((x) => x.replace(/`/g, '').trim()).filter(Boolean);
            const cols = columnsOf.get(sourceTable);
            for (const col of key) if (cols && !cols.has(col)) fail(erdFile, keyLine.line, `${entity}: the legacy key ${col} is not a column of ${sourceTable}`);
            if (entities.has(sourceTable)) fail(erdFile, sourceLine.line, `${entity}: ${sourceTable} is already the source of ${entities.get(sourceTable).entity}`);
            else entities.set(sourceTable, { entity, legacyKey: key });
          }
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

  const sourceLine = readme ? readme.map((l) => l.trim()).find((l) => /^Source: [a-z][a-z0-9-]*$/.test(l)) : null;
  const tables = new Map();
  for (const n of allTables) tables.set(n, { module: tableOwner.get(n) ?? null, scope: scopes.get(n) ?? null, columns: columnsOf.get(n) ?? new Map() });
  const model = { source: sourceLine ? sourceLine.slice(8) : null, modules, buildOrder: buildOrder.map((b) => b.name), tables, tenancyPaths, entities, generic };
  return { problems, model };
}
