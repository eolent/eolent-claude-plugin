---
name: add-module
description: Add a module or an entity to an Eolent application the Eolent way (requirement and data design first, then the eolent tools, tests named after the requirement, checks). Use when the user asks for new data, a new module, an entity, fields or screens in an Eolent application.
---

# Add a module or an entity

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root:

- `<Name>.slnx` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `settings.gradle.kts` (Kotlin / Spring Boot, eolent-kotlin): no stack file in this plugin version. Say so, keep every step and rule of this file, and take the commands from the application's own `AGENTS.md` where it says "the stack file".

## 1. Check the tools

Call the `eolent` tool `list_modules`. It must answer for this folder. If the tool is missing, the session did not start in the application's folder or the `eolent` server is not approved: ask the user to continue the conversation in the application's folder (`claude -c` there) and approve the server in `/mcp`, and wait. Then read the application's `AGENTS.md`, section "Add a module", and follow it: it is the authority for this application.

**Package signatures.** If a restore, build or tool reports a package signature error (the stack file names them; without a stack file, any error the tool calls a signature or trust error), stop and show the user the error. Never turn the signature check off to get past it: that is the user's decision.

## 2. Before code: what and why

Follow the order of the hub's module author guide, https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md, section 1:

1. Write down with the user what the module must do as short numbered requirements (`- **T1.** ...`), each one testable. For a small application one file `docs/prd/<module>.md` is enough.
2. Write the data design next to it (`docs/erd/<module>.md`): entities, fields and types, which entity belongs to which, what must be unique. Every entity is tenant-scoped unless the user says otherwise.
3. Show both to the user and get a yes before you generate anything.

Use `search_docs` and `read_doc` of the `eolent` server for the rules (tenancy, permissions, money, numbers, events) instead of guessing an API.

## 3. Generate

- A new module: the tool `add_module` (name, first entity and its fields). Another entity in a module: `add_entity`. `get_module_guide` gives the module's own rules afterwards.
- The screens, if the application has a web project: the UI option of `add_module` or `add_entity` (`--ui` of the commands), then `sync_web_client`; the web project needs `npm install` once.
- A field that refers to another entity (a comment's ticket): the stack file's section "Reference fields". Whether the referred record exists is still a rule for the module to check.
- The schema: `add_migration` with a name that says what changed (the stack file's section "Migrations" says what it needs). Show the user the migration files. In Development the host applies them when it starts; do not apply them any other way without the user.

The stack file links the tutorial that does the same for a ticket tracker with `Ticket` and `Comment`.

## 4. Tests and checks

Give each requirement a test that names it (the stack file's section "Tests" has the form), as the module author guide's section 1 step 4 says. Then run the `checks` skill. Fix the cause of a failure, never the test.
