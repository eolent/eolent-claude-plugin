# The description format (version 2)

The contract between a **describer** (a person or an agent that reads an existing application, in any language or framework) and the `rebuild-from-description` skill, which builds an Eolent application that replaces it and takes over its data. The skill reads only the description, never the existing application's code. A describer writes this format; how it reads its source framework is its own business.

All files are Markdown in English, in one folder (the **description folder**). Parts marked **(checked)** have a fixed shape that the `validate-description` skill's script checks; keep them exactly as shown. Everything else is prose for the reader.

A description is written in **format 2**. The check also accepts **format 1**, the earlier version: format 1 has no `data/checks.md`, no load order, no joined tables, no sources of several columns and no tenants table, and the rest is the same. What is marked *(format 2)* below is required, or checked, in a description whose first line says 2.

## What a description never holds

- **Secrets**: passwords, keys, tokens, connection strings. It names where a secret lives (a file, a setting, an environment variable), never its value.
- **Rows of real data** or personal data. From a database only counts, minimum and maximum dates, distinct-value counts, the values that occur in a column with a fixed list of values, and sums of the columns the totals check needs (`data/inventory.md`).
- **Guesses presented as facts.** A statement the describer did not see in the source is marked **[inferred]** with the reason; one it could not settle goes to `questions.md`.

## The files

| File | Holds |
|---|---|
| `README.md` | The declaration, the application in one page, the map, the proposed modules and their build order |
| `data/inventory.md` | Every table of the source database |
| `data/tenancy.md` | Which tables become tenant-scoped, and the tenant of every existing row |
| `data/checks.md` | *(format 2)* The counts and sums of the source that the load is compared with |
| `prd/<Module>.md` | The draft requirements of one proposed module (the file name is the module's name) |
| `erd/<Module>.md` | The draft data design of one proposed module |
| `cross-cutting.md` | Users and sign-in, roles and permissions, history, background work, files, e-mail, languages, time zones, money, settings |
| `gaps.md` | What the application needs that a framework might not provide |
| `questions.md` | The open questions, with the owner's answers |

A `findings-for-owner.md` may be in the folder too; it is for the owner, and the skill does not read it.

Names: a **module** is one PascalCase word (`Orders`); a **table** is the source's table name as the database knows it, written in backticks wherever the format names it (`` `orders_order` ``); a **requirement id** is the module's letter and a number (`O1`).

## `README.md`

The first line is `Description format: 2` **(checked)**.

1. `## Declaration`, with the line `Source: <short name>` **(checked)**: the source system's short name, lower case letters, digits and hyphens, starting with a letter (`Source: shop`); it is the prefix of every legacy identifier the load writes. Then: what was read and what not, the source's version (a commit, a tag), whether a database was read and which (a copy, never named by its credentials), confidence per area with one line why.
2. **The application in one page**: purpose, users and roles, how it is deployed (one organisation or many, processes, database engine and version), languages, time zone, currencies, size (entities, tables, operations, screens; rows if counted).
3. **The map**: every part of the source application (whatever the framework calls it), one paragraph each, its size, and which parts it needs.
4. `## Modules` **(checked)**: one table with exactly these columns, one row per proposed module:

   | Module | Letter | Needs | Tables | Why on its own |
   |---|---|---|---|---|
   | Customers | C | - | `shop_customer`, `shop_address` | ... |
   | Orders | O | Customers | `shop_order`, `shop_orderline` | ... |

   *Letter*: one to three capital letters, unique. *Needs*: the modules it needs, comma-separated, or `-`. *Tables*: the source tables it takes over, comma-separated, each in backticks. The source framework's own tables (users, sessions, its migration history) are not modules: they are in `cross-cutting.md` and in the inventory's tables no module takes.
5. `## Build order` **(checked)**: a numbered list naming every module once (`1. Customers`), in which no module comes before one it needs.
6. `## Load order` **(checked, format 2)**: a numbered list in the order the rows are loaded. First one item `Module.Entity` for every entity that has a source table, then the later steps, `Module.Entity: field, field`, for fields filled after the records are there. Every reference is loaded after its target or named in a later step; that covers an entity that refers to itself, and modules whose records refer to each other. The check reads the references from the inventory, through each field's *Source*.

   A field of a later step is empty after its record's first step and is filled when its step comes. It is a field the record can be stored without, so its *Required* is not `yes` **(checked)**. A row with no value in the source stays empty; a row whose target was not loaded stays empty and is reported. What a delete does to a reference afterwards is the inventory's *Reference* cell and the ERD's rules, as for any other reference.

   ```markdown
   1. Customers.Customer
   2. Orders.Order
   3. Customers.Customer: lastOrder
   ```

## `data/inventory.md`

One `### `table`` heading **(checked)** per table, for example ``### `shop_order` ``, in the build order of the modules (the order is for the reader and is not checked; `##` headings that group the tables, one per module, are allowed). The tables no module takes come last, under the heading `## Tables no module takes` **(checked)**, each also as a `###` heading with the reason under it (framework-internal, obsolete, belongs to another program). Every table is under exactly one heading; every table of the `## Modules` table has one, and every heading above `## Tables no module takes` is a table of a module **(checked)**.

Under each table heading:

- the source part and entity it belongs to, the primary key (columns and type, generated or not), the row count if counted;
- the **columns table** **(checked)**, the first table under the heading, with at least these columns, in any order, and one row per column of the source table:

  | Column | Type | Null | Reference | Data | Meaning |
  |---|---|---|---|---|---|
  | id | integer | no | | plain | key |
  | customer_id | integer | no | `shop_customer.id`, restrict | plain | who ordered |
  | email | varchar(254) | yes | | personal | contact |
  | total | numeric(12,2) | no | | plain | total: yes |

  *Column*: the column's name. *Reference*: empty, or the target as `` `table.column` `` (a table of the inventory and one of its columns), optionally followed by what happens on delete. *Data*: `secret` (password hashes, tokens, keys, one-time codes), `personal` (data about a person: names, contact data, addresses, personal identifiers, free text about people), `plain`, or empty while not classified; `export-sample` has the owner classify every empty cell of a table before it samples that table, and its check fails a sampled table with an empty cell. *Null*: `yes` or `no` **(checked)**; `no` marks a required column, and the sample check fails a row with no value there. Further columns (default, meaning) may follow; write **total: yes** in the meaning of each money or quantity column whose sum the totals check compares (format 2: each has its row in `data/checks.md`);
- indexes and constraints (unique, with conditions; checks);
- differences between the source code's idea of the table and the real database, if a database was read.

Then `## Generic references` **(checked)**, for columns that point to rows of several tables (a type column says which table, an id column which row): one table with exactly the columns `| Table | Type column | Id column | Targets |`, *Targets* being comma-separated `value → `table`` pairs (the type column's value and the table it means, for example ``12 → `shop_order` ``); leave the section out when there are none. Then `## Database objects`: triggers, views, functions, extensions and hand-written SQL, with the tables each reads and writes. Then `## Other programs`. These two sections come last, and `###` headings under them name objects and programs, not tables. `## Other programs`: every program other than the application that reads or writes these tables, with the tables and whether it writes.

## `data/tenancy.md`

- What separates customers in the source today (an entity most rows lead to, a database or schema per customer, a deployment per customer, or nothing: one organisation).
- `## Tenants`: the tenants the new application starts with, each with how it is identified in the source (the key of a customer row, or "the only one"), never with personal data. *(format 2, checked)* One table with exactly these columns, at least one row:

  | Tenant | Identified by |
  |---|---|
  | Shop | the only one |

  With one row whose *Identified by* is `the only one` there is no table that stands for the tenant: the *Path to tenant* of every tenant-scoped table is `the only one`, and the load is given the tenant's id.
- `## Tables` **(checked)**: one table with exactly these columns, one row per table of the inventory:

  | Table | Scope | Path to tenant |
  |---|---|---|
  | `shop_order` | tenant | `shop_order` → `shop_customer` → `shop_company` |
  | `shop_currency` | global | - |
  | `app_session` | none | - |

  *Scope* is `tenant` (with a path), `global` (shared by all tenants; the path is `-`) or `none` (exactly the tables no module takes; the path is `-`). No table is left unclear: an unclear one is a question in `questions.md`, answered before the build.
- The rows that would get no tenant or more than one, by table, with a count if counted, and what is done with them.
- Users who work for more than one tenant.

## `data/checks.md` *(format 2)*

What the load must reproduce, computed from the source by its own queries and not from the mapped rows. A line `Measured: <which database, when>` **(checked)**, then one table with exactly these columns **(checked)**:

| Id | Kind | Table | Columns | By | Only | Target | Expected |
|---|---|---|---|---|---|---|---|
| SALES-TOTAL | sum | `shop_order` | total | month(placed_at) | - | Order.total | 9500.41 |
| ORDERS | count | `shop_order` | - | - | status = paid | Order | 12 |

- *Id*: letters, digits, `-`, `_` or `.`, unique.
- *Kind*: `count` or `sum`.
- *Table*: a table of the inventory, in backticks.
- *Columns*: the column summed, several joined with `+`; `-` for a count. An empty (`NULL`) value counts as 0.
- *By*: `-`, a column, or `month(column)`: the groups compared.
- *Only*: `-`, or `column = value`: the rows counted.
- *Target*: where the figure is in the new application: `Entity.field` for a sum, `Entity` for a count (`Module.Entity` when two modules have the name). `-` when it is not carried; the reason then stands below the table as a list item, `- TAX-BASE: <reason>`.
- *Expected*: the total over all rows, with a decimal point and no thousands separators, or `-` when it was not measured. The groups are computed at load time.

Every column marked **total: yes** in a module's table is in the *Columns* of at least one sum.

## `prd/<Module>.md`

In the shape of the hub's [module author guide](https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md), section 1, step 1, with these parts:

- **Purpose and users**, **Concepts**.
- **Requirements** **(checked)**: each a list item that starts with the id in bold, `- **O1.** An order has at least one line before it can be confirmed.`, with the module's letter; ids are unique. Each is testable, and each is a rule the source enforces or a behaviour its users rely on (lists with their filters, sort orders and paging count).
- **Lifecycles**: each status with its transitions, who may do each, what each triggers, which are final.
- **Calculations** with a worked example each (money: currency, rounding, order of discounts and taxes; quantities and units; dates and periods; numbering: series, resets, gaps).
- **Permissions** per operation, and any row-level rule.
- **Events and integrations**: what is sent, received, imported, exported; trigger; what happens on failure.
- **Screens**: per screen, purpose, data shown, filters, actions, forms.
- **Out of scope.**
- `## Enforced by` **(checked)**: one table with exactly the columns `| Requirement | Where |`, one row per requirement id of the file (no other ids), *Where* being the place in the source that enforces it today, or `nothing`.

## `erd/<Module>.md`

One `### <Entity>` heading per entity (a PascalCase name). Under each, two lines **(checked)**:

- `Source table: `table`` (one of the module's tables) or `Source table: new` for an entity with no source rows;
- `Legacy key: <column>` (the source key that becomes the legacy identifier; several columns comma-separated), or `Legacy key: -` exactly when the source table is `new`.

Then the fields **(checked)**: one table with at least the columns `| Field | Type | Required | Source |`, one row per field, *Source* never empty: a source column (`` `shop_order.total_amount` ``), `computed from ...`, or `new`. *(format 2)* A field that adds several columns names each, `` `shop_order.tax_state` + `shop_order.tax_city` ``, and each is a column of the inventory **(checked)**. An empty (`NULL`) column counts as 0; when all are empty the field is empty. *Type* is a business type (text with length, whole number, decimal with precision, amount of money with its currency, date, moment with time zone, yes/no, status from a list, reference to another entity). Further columns (default, unique, meaning) may follow. Then the rules the database enforces and those it cannot.

*(format 2)* One record that is spread over several tables has, under `Source table:`, one line per further table: ``Joined: `table` on `column` `` **(checked)**. The table is one of the module's; the column is either a column of the joined table that refers to the source table (or to a table joined above), or a column of one of those that refers to the joined table. The legacy key stays the source table's. A joined table belongs to that one record: no other entity has it as its source or joins it **(checked)**.

Every table of the module is the source table of at least one entity, or joined to one **(checked)**. An entity is tenant-scoped unless `data/tenancy.md` says its table is global. A many-to-many relation or a reference that can point to several kinds of record becomes an explicit entity or reference; the ERD says how.

## `cross-cutting.md`

- **Users and sign-in**: the user data, how people sign in, the number of users if counted, administrators. Eolent keeps no passwords (users sign in at an identity provider): say which user data must go to the provider and which stays in the application.
- **Roles and permissions**: every role or group with its permissions, and what each does in practice.
- **History and audit**: what is recorded today and who reads it.
- **Background work**: scheduled and queued jobs, what each does, how often, what happens on failure.
- **Files, e-mail, caching, search, imports and exports, printed documents.**
- **Languages, formats, time zones, money.**
- **Settings**: per installation, per organisation, per user.

## `gaps.md`

One list item per need a framework might not meet, with where it is in the source (a job scheduler, file storage, row-level permissions, full-text search, printed documents, e-mail). The describer lists the need; it does not judge whether Eolent has it. `- none` when there is none.

## `questions.md`

One `### Q<n>` heading per question **(checked)** (`### Q1`), numbered from 1 without gaps, with the question and why it matters under it. The owner writes the answer under each as a line starting with `**Answer:**` and some text **(checked before the build)**. A description with no questions has the line `No questions.`
