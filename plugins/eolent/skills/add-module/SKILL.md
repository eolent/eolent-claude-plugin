---
name: add-module
description: Add a module or an entity to an Eolent application the Eolent way (requirement and data design first, then the eolent tools, tests named after the requirement, checks). Use when the user asks for new data, a new module, an entity, fields or screens in an Eolent application.
---

# Add a module or an entity

## 1. Check the tools

Call the `eolent` tool `list_modules`. It must answer for this folder. If the tool is missing, the session did not start in the application's folder or the `eolent` server is not approved: ask the user to continue the conversation in the application's folder (`claude -c` there) and approve the server in `/mcp`, and wait. Then read the application's `AGENTS.md`, section "Add a module", and follow it: it is the authority for this application.

**Package signatures.** If a restore, build or tool reports a NuGet signature error (`NU3028`, `NU3037` or any other `NU30xx`), stop and show the user the error. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false` or otherwise turn the check off to get past it: that is the user's decision.

## 2. Before code: what and why

Follow the order of the hub's module author guide, https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md, section 1:

1. Write down with the user what the module must do as short numbered requirements (`- **T1.** ...`), each one testable. For a small application one file `docs/prd/<module>.md` is enough.
2. Write the data design next to it (`docs/erd/<module>.md`): entities, fields and types, which entity belongs to which, what must be unique. Every entity is tenant-scoped unless the user says otherwise.
3. Show both to the user and get a yes before you generate anything.

Use `search_docs` and `read_doc` of the `eolent` server for the rules (tenancy, permissions, money, numbers, events) instead of guessing an API.

## 3. Generate

- A new module: the tool `add_module` (name, first entity and its fields). Another entity in a module: `add_entity`. `get_module_guide` gives the module's own rules afterwards.
- The screens, if the application has a web project: the UI option of `add_module` or `add_entity` (`--ui` of the commands), then `sync_web_client`; the web project needs `npm install` once.
- A field that refers to another entity (a comment's ticket): the command line takes `--field ticketId:guid:required:ref=Ticket`, which also gives the screen a picker; the `add_entity` tool has no option for it yet, so for such a field the command line is needed: `dnx Eolent.Cli@0.2.0-alpha.2 --yes entity add ...`. Before you run it, **stop and ask the user**, and show them the command and this choice: (a) run it **without** `DOTNET_NUGET_SIGNATURE_VERIFICATION`; the restore the command runs then checks package signatures only as NuGet's default on this platform does (the same as `dotnet build` in this folder and the `eolent` server's own restores; on macOS that default skips the check), because with the variable set the restore fails on an old package every application has (`NetArchTest.Rules` 1.3.2, NU3037); or (b) make the entity with the `add_entity` tool and add the reference field by hand, following the tutorial. Run (a) only on the user's yes to it; never decide it yourself, and never set the variable to `false`. Whether the referred record exists is still a rule for the module to check.
- The schema: `add_migration` with a name that says what changed (it needs `dotnet ef --version` to answer; if not, see the `start` skill). Show the user the migration files. In Development the host applies them when it starts; do not apply them any other way without the user.

The tutorial does the same for a ticket tracker with `Ticket` and `Comment`: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/tutorial-ticket-tracker.md (parts 1, 2 and 5).

## 4. Tests and checks

Give each requirement a test that names it (`[Trait("requirement", "T1")]`), as the module author guide's section 1 step 4 says. Then run the `checks` skill. Fix the cause of a failure, never the test.
