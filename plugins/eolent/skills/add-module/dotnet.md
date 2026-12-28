# add-module: the .NET backend

The commands of the `add-module` skill for eolent-dotnet `0.2.0-alpha.19`. The skill's `SKILL.md` says the order; this file says how.

**Package signatures.** The signature errors are NuGet's `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## Add-on packages

An add-on's backend is NuGet packages (`Eolent.<Name>` and the ones its README names, such as `Eolent.Parties`): add each to `Directory.Packages.props` and the host project at the **same version as `Eolent.Kernel*`** in the application, register its module as the README's "Use it in an application" shows (`modules.AddModule(...)`, `app.MapEolent<Name>()`), then `add_migration`. For the web project, `npm install @eolent/<name>@<that version>`.

## Reference fields

The `add_entity` tool's field option `reference`: the entity of the same module whose id a `guid` field holds (for example `Ticket` for a comment's `ticketId`). The referred entity must exist first; with screens, its screens too, and the field's screen then offers a picker of it. With `required`, a create must name a row of the tenant (there is no foreign key). The first entity of `add_module` cannot have a reference: make it, then add the entity that refers to it with `add_entity`.

## Fixed values and lists

- Fixed values: a `string` field with `values` (PascalCase codes, for example `["Open", "InProgress", "Closed"]`) and optionally `default`. The server refuses any other value and the form shows a select.
- A list a tenant manages: `add_entity` or `add_module` with `lookup: true` and optionally `rows` (`{"code": "Low"}`, `{"code": "Urgent", "name": "Very urgent"}`), and no `fields`: a lookup has `name`, `code` and `sortOrder`. The host adds the starting rows when it starts, and when a tenant is created, to each tenant that has no row of the lookup. So a tenant that deletes them all gets them back at the next start. A `reference` to it shows a select of its rows. Add the lookup before the entity that refers to it.

## Deletes

`add_entity` with `delete: true` (`--delete`) writes a delete that keeps the row: the entity implements `ISoftDeletable`, gets the permissions `<Module>.<Plural>.Restore` and `.Purge`, `POST .../{id}/actions/restore` and `.../actions/purge`, the list answers `filter[deleted]=true` to a person who holds one of them, and with screens the web definition says `softDelete: true`, so the screens offer Undo, the _Deleted_ view with Restore and Purge. `hardDelete: true` (`--hard-delete`, needs `delete`) removes the row for good instead. `soft_delete_entity` (`eolent entity soft-delete <Module> <Entity>`) converts the delete of an entity that exists; it checks every place it changes before it writes any file, a repeat changes nothing, and it names the migration to add: `add_migration` with `SoftDelete<Entity>` (the columns `IsDeleted`, `DeletedAt`, `DeletedBy`). `DeletedBy` is the caller itself: for an agent its own id (the user it acts for is `onBehalfOf` in the audit entry), for a host principal the operator; code that reads `deletedBy` must not expect the user. A deleted row is kept for 30 days by the daily purge job; the setting is `Jobs.SoftDelete.RetentionDays`. A value of `0` purges at once, so there is nothing to restore, and the kit cannot read the setting yet, so Undo would answer `404`: tell the user not to set it unless they want that. Legal hold and per-entity retention are paid and not part of this.

## Migrations

`add_migration` needs `dotnet ef --version` to answer; if not, see the `start` skill's stack file.

## Tests

A test names its requirement with `[Trait("requirement", "T1")]`.

## The tutorial

https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.19/docs/tutorial-ticket-tracker.md (parts 1, 2 and 5).
