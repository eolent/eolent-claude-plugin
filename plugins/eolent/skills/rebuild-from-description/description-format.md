# The description format (version 1)

The contract between a **describer** (a person or an agent that reads an existing application, in any language or framework) and the `rebuild-from-description` skill, which builds an Eolent application that replaces it and takes over its data. The skill reads only the description, never the existing application's code. A describer writes this format; how it reads its source framework is its own business.

All files are Markdown in English, in one folder (the **description folder**). The first line of `README.md` is `Description format: 1`.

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
| `prd/<module>.md` | The draft requirements of one proposed module |
| `erd/<module>.md` | The draft data design of one proposed module |
| `cross-cutting.md` | Users and sign-in, roles and permissions, history, background work, files, e-mail, languages, time zones, money, settings |
| `gaps.md` | What the application needs that a framework might not provide |
| `questions.md` | The open questions, with the owner's answers |

A `findings-for-owner.md` may be in the folder too; it is for the owner, and the skill does not read it.

## `README.md`

1. **Declaration**: the source system's **short name** (lower case letters, for example `shop`: the prefix of every legacy identifier the load writes), what was read and what not, the source's version (a commit, a tag), whether a database was read and which (a copy, never named by its credentials), confidence per area with one line why.
2. **The application in one page**: purpose, users and roles, how it is deployed (one organisation or many, processes, database engine and version), languages, time zone, currencies, size (entities, tables, operations, screens; rows if counted).
3. **The map**: every part of the source application (whatever the framework calls it), one paragraph each, its size, and which parts it needs.
4. **The proposed modules**: a table with, per module, its name (one PascalCase word), the source parts and tables it takes over, a **requirement letter** no other module uses, the modules it needs, and why it stands on its own; then the **build order**, in which no module comes before one it needs and which has no cycle. The source framework's own tables (users, sessions, its migration history) are not modules: they are in `cross-cutting.md` or in the inventory's list of tables no module takes.

## `data/inventory.md`

One section per table, in the build order of the modules, then a section **Tables no module takes** with the reason for each (framework-internal, obsolete, belongs to another program). Per table:

- the source part and entity it belongs to, the table name, the primary key (columns and type, generated or not), the row count if counted;
- a table of the columns: column, database type, null or not, default, constraint or reference (target table and column, and what happens on delete), meaning in a few words, and **total: yes** for each money or quantity column whose sum the totals check compares;
- indexes and constraints (unique, with conditions; checks);
- differences between the source code's idea of the table and the real database, if a database was read.

Then **Database objects**: triggers, views, functions, extensions and hand-written SQL, with the tables each reads and writes. Then **Other programs**: every program other than the application that reads or writes these tables, with the tables and whether it writes.

## `data/tenancy.md`

- What separates customers in the source today (an entity most rows lead to, a database or schema per customer, a deployment per customer, or nothing: one organisation).
- **The tenants**: the list of tenants the new application starts with, each with how it is identified in the source (the key of a customer row, or "the only one"), never with personal data.
- Per table of the inventory: **tenant-scoped** with the path from a row to its tenant (`order_line → order → customer → company`), **global** (shared by all tenants), or **no module** (as the inventory says). No table is left unclear: an unclear one is a question in `questions.md` and is answered before the build.
- The rows that would get no tenant or more than one, by table, with a count if counted, and what is done with them.
- Users who work for more than one tenant.

## `prd/<module>.md`

In the shape of the hub's [module author guide](https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md), section 1, step 1, with these parts:

- **Purpose and users**, **Concepts**.
- **Requirements**, numbered with the module's letter (`- **O1.** An order has at least one line before it can be confirmed.`), each testable, each a rule the source enforces or a behaviour its users rely on (lists with their filters, sort orders and paging count).
- **Lifecycles**: each status with its transitions, who may do each, what each triggers, which are final.
- **Calculations** with a worked example each (money: currency, rounding, order of discounts and taxes; quantities and units; dates and periods; numbering: series, resets, gaps).
- **Permissions** per operation, and any row-level rule.
- **Events and integrations**: what is sent, received, imported, exported; trigger; what happens on failure.
- **Screens**: per screen, purpose, data shown, filters, actions, forms.
- **Out of scope.**
- **Enforced by**: a table with each requirement id and the place in the source that enforces it today, or "nothing".

## `erd/<module>.md`

Per entity: its fields with business types (text with length, whole number, decimal with precision, amount of money with its currency, date, moment with time zone, yes/no, status from a list, reference to another entity), required or optional, defaults, the entity it belongs to, what must be unique, the rules the database enforces and those it cannot. **Every field names its source**: a source table and column (`orders_order.total_amount`), "computed from ..." or "new". **Every entity names its source table** and the source key that becomes its legacy identifier, or "new" for an entity with no source rows. An entity is tenant-scoped unless `data/tenancy.md` says its table is global. A many-to-many relation or a reference that can point to several kinds of record becomes an explicit entity or reference; the ERD says how.

## `cross-cutting.md`

- **Users and sign-in**: the user data, how people sign in, the number of users if counted, administrators. Eolent keeps no passwords (users sign in at an identity provider): say which user data must go to the provider and which stays in the application.
- **Roles and permissions**: every role or group with its permissions, and what each does in practice.
- **History and audit**: what is recorded today and who reads it.
- **Background work**: scheduled and queued jobs, what each does, how often, what happens on failure.
- **Files, e-mail, caching, search, imports and exports, printed documents.**
- **Languages, formats, time zones, money.**
- **Settings**: per installation, per organisation, per user.

## `gaps.md`

One line per need a framework might not meet, with where it is in the source (a job scheduler, file storage, row-level permissions, full-text search, printed documents, e-mail). The describer lists the need; it does not judge whether Eolent has it.

## `questions.md`

Numbered questions, each answerable in a sentence, each with why it matters. The owner writes the answer under each one (`**Answer:** ...`) before the build starts.
