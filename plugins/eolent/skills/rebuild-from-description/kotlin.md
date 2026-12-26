# rebuild-from-description: the Kotlin backend

The commands of the `rebuild-from-description` skill for eolent-kotlin `0.2.0-alpha.17`. The skill's `SKILL.md` says the order; this file says how. The rules come from the hub's [ADR 0009](https://github.com/eolent/eolent/blob/main/docs/adr/0009-cross-module-references.md) rule 5 and the [module author guide](https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md) (*Erasure and migration*); this file only says where the code goes.

**Package signatures.** The Kotlin tooling's hash errors are named in the `start` skill's [kotlin.md](../start/kotlin.md) ("Package signatures"). Stop on any of them.

## Legacy identifiers

The `add_module` and `add_entity` tools have no option for a legacy identifier in `0.2.0-alpha.17`, and eolent-kotlin has no module that carries one to copy from. It is added by hand after the entity is generated, in the order of the module's own `AGENTS.md` ("A property of an existing entity"):

- a migration (`add_migration`, the same change in both databases' files): the column (100 characters) and a unique index on the tenant and the column;
- the property on the domain entity, and the store's lookup by it in the application and infrastructure layers;
- a migration-only use case that creates a row with its legacy identifier, and a lookup that resolves a legacy identifier to the new id for other modules, behind the permission `<Module>.Migration.Resolve` in the module's `module.json`, usable only by a host principal (ADR 0009 rules 2 and 5).

Erasure and the tombstone of a legacy key (the module author guide's *Erasure and migration*) apply only to entities with personal data; ask the user which entities hold it (`cross-cutting.md` and the ERDs say what is personal).

Show the user the change of each entity (the column, its length and index, the store method) before you make it. The legacy identifier is not part of the module's HTTP API.

## The load

The application template of `0.2.0-alpha.17` has no load runner, and no way to run code as a host principal outside an HTTP request. Until eolent-kotlin has one, propose to the user, and write only on their yes:

- a separate Gradle project in the application (`include` in `settings.gradle.kts`) that depends on the modules' application and contracts projects, in two parts: a **reader** per source that yields rows by source table and column (one for the source database, with its own read-only connection from an environment variable and a JDBC driver; one for a sample folder of the `export-sample` skill, reading its JSON files with Jackson and no driver, decimals from strings), and one **writer** that maps the rows through the ERD and calls each module's migration-only use case per row in the build order. What the writer does with each row (written, or not written and reported; a row with no tenant) is the skill's step 7, word for word: a reported row is never counted as loaded;
- **the principal it runs as**: a host principal holding a host-level role (for example `migration`) that holds each loaded module's `<Module>.Migration.Resolve` permission. Ask `search_docs` for a way to run as one; if there is none, stop and tell the user: the load must not bypass the permission check without the user's explicit decision, which the project then states in its README;
- the counts-and-totals check as part of it, exactly as the skill's step 7 defines it (per table loaded plus reported, per tenant for a tenant-scoped table with a row that has no tenant counted in its table only, the total columns), printing that table and exiting with a non-zero code on a difference.

Say that this is hand work that the application's checks know nothing about, and that it is replaced once eolent-kotlin has a load runner. Ask the user before you add a JDBC driver for the source's engine: show its Maven coordinates and the exact version, add it to `gradle/libs.versions.toml` and the load project only, never to the host. The plugin README says the same.
