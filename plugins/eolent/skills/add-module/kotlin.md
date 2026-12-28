# add-module: the Kotlin backend

The commands of the `add-module` skill for eolent-kotlin `0.2.0-alpha.19`. The skill's `SKILL.md` says the order; this file says how. The same commands are in the application's `AGENTS.md` ("Building it") and, after the module exists, in the module's own `AGENTS.md` (`get_module_guide`).

**Package signatures.** The Kotlin tooling's hash errors are named in the `start` skill's [kotlin.md](../start/kotlin.md) ("Package signatures"): the launcher's `has SHA-256 ..., not the pinned ...`, the Gradle wrapper's `Verification of Gradle distribution failed!` and npm's `EINTEGRITY`. Stop on any of them; never edit a pinned hash.

## Add-on packages

No add-on has a Kotlin backend yet. If the catalog or the add-on's README says one exists, use its Maven coordinates at the **same version as the application's Eolent version** (`gradle.properties`), register it as its README shows, and `add_migration`. For the web project, `npm install @eolent/<name>@<that version>`.

## Reference fields

The `add_entity` tool's field option `reference`: the entity of the same module whose id a `guid` field holds (for example `Ticket` for a comment's `ticket`). The referred entity must exist first; with screens, the field's screen offers a picker of it. The first entity of `add_module` cannot have one: make it, then add the entity that refers to it with `add_entity`. With `required`, a create without it, or naming no row of the tenant, is refused (`add_entity` refuses a required reference to the entity itself: make that one optional). There is no foreign key: a delete does not look for rows that still refer to the deleted one, so the module checks that where it matters.

`add_entity` also chooses the entity's operations: `delete` (with `deletePermission` for a permission other than `<Module>.<Plural>.Delete`), `noCreate` and `noUpdate`.

## Deletes

`add_entity` with `delete: true` (`--delete`) writes a delete that keeps the row: the row class implements `SoftDeletable`, the entity gets the permissions `<Module>.<Plural>.Restore` and `.Purge` with their two actions, `filter[deleted]=true` on the list for a person who holds one of them, and the migration that adds the columns in both databases. `hardDelete: true` (`--hard-delete`, needs `delete`) removes the row for good instead. `soft_delete_entity` (`java eolent/Eolent.java entity soft-delete <Module> <Entity>`) converts the delete of an entity that exists, checks every place it changes before it writes, and writes the migration itself into both databases' folders (named `soft_delete_<table>`; do not call `add_migration` for it, and a repeat writes nothing more). The host applies it when it starts in development, or `migrations apply`: show it to the user. Rows deleted before the conversion are gone for good. `deleted_by` is the caller itself: for an agent its own id (the user it acts for is `onBehalfOf` in the audit entry); code that reads it must not expect the user. A deleted row is kept for 30 days by the daily purge job (setting `Jobs.SoftDelete.RetentionDays`). Known gap in `0.2.0-alpha.19`: the web definition that the Kotlin generator writes lacks `"softDelete": true`, so generated screens show the plain delete (no Undo, no _Deleted_ list) until that line is added to the entity's definition in the web project; tell the user, and add it only if they agree. Legal hold and per-entity retention are paid and not part of this.

## Fixed values and lists

- Fixed values: a `string` field with `values` (PascalCase codes, for example `["Open", "InProgress", "Closed"]`) and optionally `default`. The server refuses any other value and the form shows a select. Their labels are in the module's catalogs, one file per culture (`i18n/en.json`, `i18n/cs.json`).
- A list a tenant manages: `add_entity` or `add_module` with `lookup: true` and optionally `rows` (`{"code": "Low"}`, `{"code": "Urgent", "name": "Very urgent"}`), and no `fields`; on the command line `eolent entity add Priority --module <Module> --plural Priorities --lookup --row Low --row Urgent="Very urgent"`. A lookup has `name`, `code` and `sortOrder`; its rows are given to every tenant by the kernel's tenant seeds, and a tenant that deletes them all gets them back at the next start. A `reference` to it shows a select of its rows. `rows` without `lookup` are refused. Add the lookup before the entity that refers to it.

## Czech texts

There is no tool for this: the generator writes the fixed Czech words but leaves the entity and field names (the first entries of the `cs` block of `web/src/modules/<module>/<entity>.messages.ts`, marked by a comment) and the value labels in `i18n/cs.json` in English. Translating them by editing those two files is a supported step, not a deviation from the generated code; no test depends on the wording, and a repeated `add_entity` keeps a value label already in `cs.json` (the module's own `AGENTS.md`, which `get_module_guide` returns, tells the user to translate the value labels in `0.2.0-alpha.19`; its text on the names and on the tests comes with a later release of eolent-kotlin, so where the two differ, the module's `AGENTS.md` wins). Do it once after `add_entity`, when the user wants a Czech interface.

## Migrations

`add_module` and `add_entity` write the entity's table themselves, as a Flyway migration for both databases (`src/main/resources/db/migration/postgresql` and `mysql`), with the next free version. `add_migration` writes an empty pair for a change written by hand: write the same change into both files. The `eolent` server of `.mcp.json` applies no migration (it has no `--allow-database`); the host applies them when it starts in development, or the user runs `java eolent/Eolent.java migrations apply`.

## Tests

`add_module` and `add_entity` write an API test per entity (`src/test/kotlin/.../<Plural>ApiTest.kt`, on a real database in Docker). A test of a requirement carries its id in its name, for example ``fun `T1 a ticket belongs to one tenant`()``.

## The tutorial

eolent-kotlin has no tutorial of its own in `0.2.0-alpha.19`. The steps of the .NET tutorial's parts 1, 2 and 5 (a ticket tracker with `Ticket` and `Comment`) are the same in kind, with the tools above: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.19/docs/tutorial-ticket-tracker.md. The module's own `AGENTS.md` says how to change it by hand.
