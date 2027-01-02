// The checked parts that description format 2 adds (../rebuild-from-description/description-format.md): joined tables,
// sources of several columns, data/checks.md, the load order and the tenants table. Used by description.mjs only.
// `fail` is (file, line, message) => void. No dependencies: Node 18 or later.
import { sameHeader, section, table } from './markdown.mjs';

const ONLY_ONE = 'the only one';
const unquote = (text) => (text ?? '').replace(/`/g, '').trim();
const oneColumn = (text) => /^`([^`.]+)\.([^`]+)`$/.exec(text.trim());

// The "Joined: `table` on `column`" lines of an entity. The column is one that refers from the joined table to a table the
// record already has (its source table or an earlier joined one), or the other way round. Returns the joined tables.
export function checkJoins(body, entity, sourceTable, moduleTables, columnsOf, fail) {
  const record = [sourceTable];
  for (const { text, line } of body) {
    if (!/^Joined:/.test(text.trim())) continue;
    const m = /^Joined: `([^`]+)` on `([^`]+)`$/.exec(text.trim());
    if (!m) fail(line, `${entity}: the line must be "Joined: \`table\` on \`column\`"`);
    else if (!sourceTable) fail(line, `${entity}: only an entity with a source table has joined tables`);
    else if (!moduleTables.includes(m[1])) fail(line, `${entity}: the joined table ${m[1]} is not a table of the module`);
    else if (record.includes(m[1])) fail(line, `${entity}: the table ${m[1]} is already part of the record`);
    else {
      const [, joined, column] = m;
      const refers = (from, to) => {
        const target = columnsOf.get(from)?.get(column)?.reference?.table;
        return to.includes(target);
      };
      if (!refers(joined, record) && !record.some((t) => refers(t, [joined]))) {
        fail(line, `${entity}: ${column} is neither a column of ${joined} that refers to ${record.join(' or ')} nor the other way round`);
      }
      record.push(joined);
    }
  }
  return record.slice(1);
}

// A joined table belongs to one record: no other entity has it as its source or joins it, or its rows were loaded twice.
export function checkOneOwner(entityList, fail) {
  entityList.forEach((entity, at) => {
    for (const t of entity.joined) {
      const other = entityList.find((e, i) => e !== entity && (e.sourceTable === t || (i < at && e.joined.includes(t))));
      if (other) fail(entity.module, `${entity.name}: the joined table ${t} already belongs to ${other.module}.${other.name}`);
    }
  });
}

// A field's source that adds several columns: "`table.a` + `table.b`". Every part must be a column of the inventory.
export function checkSummedSource(source, field, columnsOf, fail) {
  if (!source.startsWith('`') || !source.replace(/`[^`]*`/g, '').includes('+')) return;
  for (const part of source.split('+')) {
    const m = oneColumn(part);
    if (!m) fail(`${field}: "${part.trim()}" must be a column written as \`table.column\``);
    else if (!columnsOf.get(m[1])?.has(m[2])) fail(`${field}: ${m[1]}.${m[2]} is not a column of the inventory`);
  }
}

// "## Tenants" of data/tenancy.md. Returns whether the one tenant has no table ("the only one").
export function checkTenants(tenancy, fail) {
  const s = section(tenancy, '## Tenants');
  const t = s && table(s.lines);
  if (!s) fail(0, 'the section "## Tenants" is missing');
  else if (!t || !sameHeader(t.header, ['Tenant', 'Identified by'])) fail(s.line, 'the tenants table must have the columns | Tenant | Identified by |');
  else {
    if (t.rows.length === 0) fail(t.line, 'the tenants table has no rows');
    for (const { cells: [name, by], line } of t.rows) {
      if (!name) fail(line, 'a tenant has no name');
      if (!by) fail(line, `${name}: "Identified by" is empty`);
      else if (t.rows.length > 1 && unquote(by) === ONLY_ONE) fail(line, `${name}: "${ONLY_ONE}" is for a single tenant`);
    }
    return t.rows.length === 1 && unquote(t.rows[0].cells[1]) === ONLY_ONE;
  }
  return false;
}

// The entity a "Module.Entity" or "Entity" names, among the ERDs' entities; a message when it is none or several.
function findEntity(name, entityList) {
  const parts = name.split('.');
  const found = entityList.filter((e) => e.name === parts.at(-1) && (parts.length === 1 || e.module === parts[0]));
  if (parts.length > 2 || found.length === 0) return { problem: `${name} is not an entity of the ERDs` };
  if (found.length > 1) return { problem: `${name} is in several modules; write Module.${name}` };
  return { entity: found[0] };
}

// data/checks.md: the "Measured:" line, the expected sums and counts, and a row for every "total: yes" column.
export function checkSums(lines, entityList, columnsOf, moduleTables, fail) {
  if (!lines.some((l) => /^Measured:\s*\S/.test(l.trim()))) fail(0, 'the line "Measured: <which database, when>" is missing');
  const at = lines.findIndex((l) => l.trim().startsWith('|'));
  const header = ['Id', 'Kind', 'Table', 'Columns', 'By', 'Only', 'Target', 'Expected'];
  const t = table(lines.map((text, i) => ({ text, line: i + 1 })));
  if (at < 0 || !t || !sameHeader(t.header, header)) {
    fail(0, `the checks table must have the columns | ${header.join(' | ')} |`);
    return;
  }
  const below = lines.slice(t.rows.at(-1)?.line ?? t.line + 1);
  const ids = new Set();
  const summed = new Set(); // "table.column"
  for (const { cells, line } of t.rows) {
    const [id, kind, tableCell, columnsCell, by, only, target, expected] = cells.map((c) => unquote(c));
    const bad = (message) => fail(line, `${id}: ${message}`);
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(id ?? '')) fail(line, `the id "${id}" must be letters, digits, "-", "_" or "."`);
    else if (ids.has(id)) bad('the id is used twice');
    ids.add(id);
    if (!['count', 'sum'].includes(kind)) bad(`the kind "${kind}" must be count or sum`);
    const columns = columnsOf.get(tableCell);
    if (!/^`[^`]+`$/.test(cells[2] ?? '') || !columns) {
      bad(`the table ${cells[2]} must be a table of the inventory, in backticks`);
      continue;
    }
    const isColumn = (c) => columns.has(c);
    if (kind === 'count' && columnsCell !== '-') bad('a count has "-" as its columns');
    if (kind === 'sum') {
      for (const c of (columnsCell ?? '').split('+').map((x) => x.trim())) {
        if (!isColumn(c)) bad(`"${c}" is not a column of ${tableCell}`);
        else summed.add(`${tableCell}.${c}`);
      }
    }
    const month = /^month\((.+)\)$/.exec(by ?? '');
    if (by !== '-' && !isColumn(month ? month[1].trim() : by)) bad(`"By" must be "-", a column of ${tableCell} or month(column)`);
    const condition = /^([^=]+?)\s*=\s*(.+)$/.exec(only ?? '');
    if (only !== '-' && !(condition && isColumn(condition[1].trim()))) bad(`"Only" must be "-" or "column = value" with a column of ${tableCell}`);
    if (expected !== '-' && !/^-?\d+(\.\d+)?$/.test(expected ?? '')) bad(`"Expected" must be "-" or a number with a decimal point`);
    if (target === '-') {
      const reason = below.some((l) => /^- /.test(l.trim()) && l.replace(/[*`]/g, '').trim().startsWith(`- ${id}: `));
      if (!reason) bad(`a check with no target needs its reason below the table ("- ${id}: ...")`);
      continue;
    }
    const parts = (target ?? '').split('.');
    const field = kind === 'sum' ? parts.pop() : null;
    const { entity, problem } = parts.length > 0 ? findEntity(parts.join('.'), entityList) : { problem: `the target of a sum is Entity.field` };
    if (problem) bad(problem);
    else if (field !== null && !entity.fields.some((f) => f.name === field)) bad(`${entity.name} has no field ${field}`);
  }
  for (const name of moduleTables) {
    for (const [column, c] of columnsOf.get(name) ?? []) {
      if (c.total && !summed.has(`${name}.${column}`)) fail(0, `${name}.${column} is marked "total: yes" and no sum covers it`);
    }
  }
}

// "## Load order" of README.md: "Module.Entity" items, then later steps "Module.Entity: field, field". Every entity with a
// source table is listed once, and every reference is loaded after its target or named in a later step.
export function checkLoadOrder(readme, entityList, columnsOf, fail) {
  const s = section(readme, '## Load order');
  if (!s) {
    fail(0, 'the section "## Load order" is missing');
    return [];
  }
  const loaded = entityList.filter((e) => e.sourceTable);
  const position = new Map(); // entity -> index among the first steps
  const later = new Map(); // entity -> Set of fields
  const steps = [];
  for (const { text, line } of s.lines) {
    const item = /^\d+\.\s+(.+)$/.exec(text.trim());
    if (!item) continue;
    const [name, ...rest] = unquote(item[1]).split(':');
    const fields = rest.join(':').split(',').map((f) => f.trim()).filter(Boolean);
    const { entity, problem } = findEntity(name.trim(), entityList);
    if (problem) fail(line, problem);
    else if (name.trim() !== `${entity.module}.${entity.name}`) fail(line, `write ${entity.module}.${entity.name}`);
    else if (!entity.sourceTable) fail(line, `${name.trim()} has no source table, so nothing loads it`);
    else if (rest.length === 0) {
      if (later.size > 0) fail(line, `${name.trim()}: the later steps come last`);
      if (position.has(entity)) fail(line, `${name.trim()} is listed twice`);
      else position.set(entity, position.size);
      steps.push({ entity: name.trim(), fields: [] });
    } else {
      if (!position.has(entity)) fail(line, `${name.trim()}: a later step comes after the entity's own step`);
      if (fields.length === 0) fail(line, `${name.trim()}: a later step names its fields`);
      const named = later.get(entity) ?? new Set();
      for (const f of fields) {
        const field = entity.fields.find((x) => x.name === f);
        if (!field) fail(line, `${entity.name} has no field ${f}`);
        else if (field.required) fail(line, `${entity.name}.${f} is required, so it cannot wait for a later step`);
        else if (named.has(f)) fail(line, `${entity.name}.${f} is named twice`);
        named.add(f);
      }
      later.set(entity, named);
      steps.push({ entity: name.trim(), fields });
    }
  }
  for (const e of loaded) if (!position.has(e)) fail(s.line, `the load order does not name ${e.module}.${e.name}`);

  // The entity that loads a table: the one whose source it is, else one that joins it.
  const ownerOf = (t) => loaded.find((e) => e.sourceTable === t) ?? loaded.find((e) => e.joined.includes(t));
  for (const e of loaded) {
    const own = [e.sourceTable, ...e.joined];
    for (const field of e.fields) {
      if (!field.source.startsWith('`')) continue;
      for (const [, from, column] of field.source.matchAll(/`([^`.]+)\.([^`]+)`/g)) {
        const to = columnsOf.get(from)?.get(column)?.reference?.table;
        if (!to || (to !== from && own.includes(from) && own.includes(to))) continue; // no reference, or a join of the record
        const target = ownerOf(to);
        if (!target || later.get(e)?.has(field.name)) continue;
        if (position.has(e) && position.has(target) && position.get(target) >= position.get(e)) {
          fail(s.line, `${e.module}.${e.name}.${field.name} refers to ${target.module}.${target.name}, which is not loaded before it: reorder, or name the field in a later step`);
        }
      }
    }
  }
  return steps;
}
