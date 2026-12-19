# rebuild-from-description: the .NET backend

The commands of the `rebuild-from-description` skill for eolent-dotnet `0.2.0-alpha.13`. The skill's `SKILL.md` says the order; this file says how. The rules come from the hub's [ADR 0009](https://github.com/eolent/eolent/blob/main/docs/adr/0009-cross-module-references.md) rule 5 and the [module author guide](https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md) (*Erasure and migration*); this file only says where the code is.

## Legacy identifiers

The `add_module` and `add_entity` tools have no option for a legacy identifier in `0.2.0-alpha.13`; it is added by hand after the entity is generated, before its migration. The reference is the Parties add-on, which has one per entity:

- the property on each domain entity (for example `Company.LegacyId`), and its column (100 characters) and unique index with the tenant in the model configuration: https://github.com/eolent/eolent-parties-dotnet/blob/v0.2.0-alpha.9/src/Eolent.Parties/Eolent.Parties.Infrastructure/PartiesStore.cs;
- the store and the migration-only service: https://github.com/eolent/eolent-parties-dotnet/blob/v0.2.0-alpha.9/src/Eolent.Parties/Eolent.Parties.Application/MigrationService.cs;
- the migration-only lookup other modules use to resolve a reference: https://github.com/eolent/eolent-parties-dotnet/blob/v0.2.0-alpha.9/src/Eolent.Parties/Eolent.Parties.Contracts/MigrationLookup.cs;
- the guard that lets only a host principal with `<Module>.Migration.Resolve` use it: https://github.com/eolent/eolent-parties-dotnet/blob/v0.2.0-alpha.9/src/Eolent.Parties/Eolent.Parties.Api/MigrationSupport.cs.

Erasure and the tombstone of a legacy key (the module author guide's *Erasure and migration*) apply only to entities with personal data; ask the user which entities hold it (`cross-cutting.md` and the ERDs say what is personal).

Show the user the change of each entity (the property, its length and index, the store method) before you make it, then `add_migration` as the `add-module` skill says. The legacy identifier is not part of the module's HTTP API.

## The load

The application template of `0.2.0-alpha.13` has no load runner: nothing runs a load apart from the web host, and nothing gives a load the host principal with the modules' `<Module>.Migration.Resolve` permissions that ADR 0009 asks for. Until eolent-dotnet has one, propose to the user, and write only on their yes:

- a separate console project in the application's solution that references the modules' Application and Contracts projects and the application's data context, in two parts: a **reader** per source that yields rows by source table and column (one for the source database, with its own read-only connection from an environment variable and a driver; one for a sample folder of the `export-sample` skill, reading its JSON files with `System.Text.Json` and no driver, decimals from strings), and one **writer** that maps the rows through the ERD and calls each module's migration service per row in the build order. What the writer does with each row (written, or not written and reported; a row with no tenant) is the skill's step 7, word for word: a reported row is never counted as loaded;
- **the principal it runs as**: a host principal holding a host-level role (for example `migration`) that the installation grants and that holds each loaded module's `<Module>.Migration.Resolve` permission (ADR 0009 rule 2; the Parties PRD, K3). The template of `0.2.0-alpha.13` has no way to run code as such a principal outside an HTTP request; ask `search_docs` for one, and if there is none, stop and tell the user: the load project must not bypass the guard (for example by replacing `IMigrationGuard` with one that allows everything) without the user's explicit decision, which the project then states in its README;
- the counts-and-totals check as part of it, exactly as the skill's step 7 defines it (per table loaded plus reported, per tenant for a tenant-scoped table with a row that has no tenant counted in its table only, the total columns), printing that table and exiting with a non-zero code on a difference.

Say that this is hand work outside what the template's architecture tests know, and that it is replaced once eolent-dotnet has a load runner. Ask the user before you add a database driver package for the source's engine: show its name, its publisher on nuget.org and the exact version, and add only that version. The plugin README says the same.
