# add-module: the .NET backend

The commands of the `add-module` skill for eolent-dotnet `0.2.0-alpha.17`. The skill's `SKILL.md` says the order; this file says how.

**Package signatures.** The signature errors are NuGet's `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## Add-on packages

An add-on's backend is NuGet packages (`Eolent.<Name>` and the ones its README names, such as `Eolent.Parties`): add each to `Directory.Packages.props` and the host project at the **same version as `Eolent.Kernel*`** in the application, register its module as the README's "Use it in an application" shows (`modules.AddModule(...)`, `app.MapEolent<Name>()`), then `add_migration`. For the web project, `npm install @eolent/<name>@<that version>`.

## Reference fields

The `add_entity` tool's field option `reference`: the entity of the same module whose id a `guid` field holds (for example `Ticket` for a comment's `ticketId`). The referred entity must exist first; with screens, its screens too, and the field's screen then offers a picker of it. With `required`, a create must name a row of the tenant (there is no foreign key). The first entity of `add_module` cannot have a reference: make it, then add the entity that refers to it with `add_entity`.

## Fixed values and lists

- Fixed values: a `string` field with `values` (PascalCase codes, for example `["Open", "InProgress", "Closed"]`) and optionally `default`. The server refuses any other value and the form shows a select.
- A list a tenant manages: `add_entity` or `add_module` with `lookup: true` and optionally `rows` (`{"code": "Low"}`, `{"code": "Urgent", "name": "Very urgent"}`), and no `fields`: a lookup has `name`, `code` and `sortOrder`. The host adds the starting rows when it starts, and when a tenant is created, to each tenant that has no row of the lookup. So a tenant that deletes them all gets them back at the next start. A `reference` to it shows a select of its rows. Add the lookup before the entity that refers to it.

## Migrations

`add_migration` needs `dotnet ef --version` to answer; if not, see the `start` skill's stack file.

## Tests

A test names its requirement with `[Trait("requirement", "T1")]`.

## The tutorial

https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.17/docs/tutorial-ticket-tracker.md (parts 1, 2 and 5).
