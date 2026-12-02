# add-module: the .NET backend

The commands of the `add-module` skill for eolent-dotnet `0.2.0-alpha.2`. The skill's `SKILL.md` says the order; this file says how.

**Package signatures.** The signature errors are NuGet's `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## Reference fields

The command line takes `--field ticketId:guid:required:ref=Ticket`, which also gives the screen a picker; the `add_entity` tool has no option for it yet, so for such a field the command line is needed: `dnx Eolent.Cli@0.2.0-alpha.2 --yes entity add ...`. Before you run it, **stop and ask the user**, and show them the command and this choice: (a) run it **without** `DOTNET_NUGET_SIGNATURE_VERIFICATION`; the restore the command runs then checks package signatures only as NuGet's default on this platform does (the same as `dotnet build` in this folder and the `eolent` server's own restores; on macOS that default skips the check), because with the variable set the restore fails on an old package every application has (`NetArchTest.Rules` 1.3.2, NU3037); or (b) make the entity with the `add_entity` tool and add the reference field by hand, following the tutorial. Run (a) only on the user's yes to it; never decide it yourself, and never set the variable to `false`.

## Migrations

`add_migration` needs `dotnet ef --version` to answer; if not, see the `start` skill's stack file.

## Tests

A test names its requirement with `[Trait("requirement", "T1")]`.

## The tutorial

https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/tutorial-ticket-tracker.md (parts 1, 2 and 5).
