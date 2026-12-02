---
name: export-sample
description: Export a small, referentially closed sample of an existing application's data (a few rows of every table a module takes over, plus every row they refer to) from a read-only copy of its database or from the running application in the user's browser, so an Eolent application rebuilt from its description can show real-looking data early. Use when the user has a description folder in the plugin's format and asks for sample, demo or preview data, a few rows per entity, or test data from the old system.
---

# Export a sample of the source's data

A **sample** is a few rows per table, **closed**: every reference from a sampled row points to a row that is also in the sample. Its format is [sample-format.md](sample-format.md); it belongs to a description folder in the [description format](../rebuild-from-description/description-format.md), which says which tables, keys, references, tenancy paths and data classes exist. It is not the migration: `rebuild-from-description` loads it only into a development or demo installation.

A sample holds real rows. Everything below that touches them follows the owner's decisions of step 2, and nothing is sent anywhere.

## 1. Check the description

Use the `validate-description` skill on the description folder (not "for a build"). Stop on any problem until it is fixed in the description.

## 2. The owner's decisions, before anything is read

Ask, and wait for an answer to each:

- **Where from**: a read-only copy of the source database (preferred), or the running source application in the user's browser (Claude in Chrome), for example when there is no copy. For a **production** database or application: only when the owner says so in this conversation for this run.
- **That you will read real values**: the query results or the pages pass through this conversation, so the owner's yes covers your reading them. You do not repeat personal values in the conversation and write nothing to disk before masking.
- **How many**: seeds per table (default 5) and the budget (default 50 rows per table, 1,000 in all).
- **Personal data**: masked (the default) or kept real, for the owner's own development installation only.
- **Where to write**: a folder the owner names, **outside every git working tree** (check: no `.git` in it or any folder above it). The default `<description folder name>-sample` next to the description folder only if that place qualifies.

## 3. Classify every column

Every column of every table you will sample must have its `Data` class in the description's inventory (`secret`, `personal`, `plain`). List the empty cells of those tables, the likely personal and secret ones first (names, e-mail, phone, address, identifiers of people, free text; password hashes, tokens, keys), ask the owner to classify them, **write the answers into the description's inventory**, and run `validate-description` again. Never take an empty cell as `plain`.

## 4. The plan

From the description only (never from the source's code): the tables to sample (every table of a module, in the build order; never a table no module takes), each table's legacy key (its ERD entity's `Legacy key:`), the references between them (the inventory's `Reference` column and its `## Generic references`), the join tables (tables of the ERD's join entities, which get no seeds), and each table's tenancy path (`data/tenancy.md`). Show the plan in a few lines and, for a database, the queries you will run, before you run any.

## 5. Read

1. **Seeds**, per table in the build order, up to the number asked: prefer rows whose references are already in the sample, then rows that have child rows, then rows that cover different values of a status column, then the most recent.
2. **The closure**, repeated until neither pass adds a row: **outward**, for every reference of every sampled row to a table of a module, add the target row; **join rows**, add every row of a join table whose two ends are both in the sample. References to a table no module takes are not followed. For a generic reference, the type value names the target table.
3. **The budget**, applied in this order so two runs on the same data give the same sample: when the closure would go over it, first set to `null` the **nullable** references that are not on a row's tenancy path, starting with the last table of the build order (recorded in the manifest's `cut`); if it is still over, drop rows whose required or tenant-deciding reference is over the budget, last table of the build order first, with the rows that depend on them (recorded in `dropped`); then run the closure again from 2.

**From a database**: read-only queries only (no temporary tables, no writes), the connection's secret from the environment, never in the conversation. **From the application in the browser**: the user signs in themselves (never type a password); read list and detail pages, or the application's own read API when it has one (prefer JSON); never submit a form or click save, delete or any action; pause between pages. Map what you read to source tables and columns through the description (the ERD's sources), take keys from links and API answers, and leave out a value you cannot map; report it by table and column with a count, never by its value.

## 6. Write

Leave out every `secret` column. If personal data is masked, give each distinct source value of a `personal` column its own placeholder, shaped by what the column holds: an e-mail address `p17@example.invalid`, a name `Person 17`, a phone number `+000 000 017`, other text `T17` (the check accepts exactly these text shapes in a masked sample), a whole number a distinct number in the column's range, a date `2000-01-01` plus a distinct number of days; another type, or a placeholder that does not fit the column's length or would not be unique after fitting, is a question to the owner before anything is written. The same value gets the same placeholder wherever it appears, in any table, so a match across tables survives. **Keys and references are never masked**: a `personal` column that is a legacy key, has a `Reference`, is the target of one, or is part of a generic reference keeps its source values only on the owner's explicit yes; otherwise the export leaves that table out and says so; make the mapping at random for this export, keep it in memory only, and never write it (not to the manifest, not as a hash). Then write one `<table>.json` per table with rows and `manifest.json` (with the budget used), as [sample-format.md](sample-format.md) says: decimals as strings, dates in ISO 8601, keys and references as in the source.

## 7. Check

Run `node <this skill's folder>/check-sample.mjs <description folder> <sample folder>` (never with `--fixture`, which is only for the plugin's own tests and refused elsewhere) (Node.js 18 or later, no packages; it reads both folders and sends nothing). It checks the description first, then that the sample is closed, keeps its tenancy paths, holds no secret and no unclassified column, and matches its manifest. Fix a problem by reading the missing rows, cutting or dropping by the rules of step 5, never by editing values; run it again until it passes.

## 8. Report

Tell the owner: where the sample is, the rows per table (seeded, referenced, join), what was cut and dropped and why, whether personal data was masked, and the columns with values you could not map (counts only). Say that the folder is their data: it must not be committed or sent anywhere, and it is loaded only into a development or demo installation (`rebuild-from-description`, "Load the sample").
