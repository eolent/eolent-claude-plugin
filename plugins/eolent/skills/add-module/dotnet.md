# add-module: the .NET backend

The commands of the `add-module` skill for eolent-dotnet `0.2.0-alpha.4`. The skill's `SKILL.md` says the order; this file says how.

**Package signatures.** The signature errors are NuGet's `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## Reference fields

The `add_entity` tool's field option `reference`: the entity of the same module whose id a `guid` field holds (for example `Ticket` for a comment's `ticketId`). The referred entity must exist first; with screens, its screens too, and the field's screen then offers a picker of it. The first entity of `add_module` cannot have one: make it, then add the entity that refers to it with `add_entity`.

## Migrations

`add_migration` needs `dotnet ef --version` to answer; if not, see the `start` skill's stack file.

## Tests

A test names its requirement with `[Trait("requirement", "T1")]`.

## The tutorial

https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.4/docs/tutorial-ticket-tracker.md (parts 1, 2 and 5).
