---
name: add-module
description: Add a module or an entity to an Eolent application the Eolent way (requirement and data design first, then the eolent tools, tests named after the requirement, checks). Use when the user asks for new data, a new module, an entity, fields or screens in an Eolent application.
---

# Add a module or an entity

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root: the `stack` of its `eolent.json`, or, without that file (a .NET application made before `0.2.0-alpha.5`), `<Name>.slnx` for .NET:

- `dotnet` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `kotlin` (Kotlin / Spring Boot, eolent-kotlin): [kotlin.md](kotlin.md).

## 1. Check the tools

Call the `eolent` tool `list_modules`. It must answer for this folder. If the tool is missing, the session did not start in the application's folder or the `eolent` server is not approved: ask the user to continue the conversation in the application's folder (`claude -c` there) and approve the server in `/mcp`, and wait. Then read the application's `AGENTS.md`, section "Add a module", and follow it: it is the authority for this application.

**Package signatures.** If a restore, build or tool reports a package signature error (the stack file names them; without a stack file, any error the tool calls a signature or trust error), stop and show the user the error. Never turn the signature check off to get past it: that is the user's decision.

## 2. Before code: what and why

Follow the order of the hub's module author guide, https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md, section 1:

1. Write down with the user what the module must do as short numbered requirements (`- **T1.** ...`), each one testable. For a small application one file `docs/prd/<module>.md` is enough.
2. Write the data design next to it (`docs/erd/<module>.md`): entities, fields and types, which entity belongs to which, what must be unique. Every entity is tenant-scoped unless the user says otherwise. For a field with only a few values (a status, a priority, a category), ask the user which kind it is and write that down:
   - **fixed values the code relies on** ("a new ticket starts Open"): a string field with a list of codes and, if wanted, a default. Adding a value later is a change of the code; renaming or removing one also needs a migration that updates the rows holding the old code;
   - **a list each tenant manages** (categories, ticket types): an entity of its own that the other entity refers to.

   The stack file's section "Fixed values and lists" says what each backend generates for these.
3. Show both to the user and get a yes before you generate anything.

Use `search_docs` and `read_doc` of the `eolent` server for the rules (tenancy, permissions, money, numbers, events) instead of guessing an API.

## 3. Generate

- A new module: the tool `add_module` (name, first entity and its fields). Another entity in a module: `add_entity`. `get_module_guide` gives the module's own rules afterwards.
- The screens, if the application has a web project: the UI option of `add_module` or `add_entity` (`--ui` of the commands), then `sync_web_client`; the web project needs `npm install` once.
- A field that refers to another entity (a comment's ticket): the stack file's section "Reference fields". A reference can be required; the stack file says what is then checked. With screens, the referred entity's screen also gets a section with the rows that refer to it; if the report asks you to add a line to a screen that was changed by hand, add it.
- A secret that belongs to a row (a password per source system, a token per environment): the field type `secret` (`add_module` or `add_entity`), never a `string`. Its name ends in `Password`, `Secret`, `Token`, `ApiKey` or `PrivateKey`, and `required` is its only option; the tool checks both and refuses the call otherwise. It is written and never read back: a read shows `<name>IsSet`. The screens cannot be generated for such an entity yet: make that call without the UI option, also an `add_module` whose first entity has the secret. The module's other entities can still get screens from their own `add_entity` calls. If the tool does not know the type, its Eolent version is too old: say so and ask the user how to go on, and do not store the secret as an ordinary field.
- With screens, translate right after generating: in each culture of the catalogs other than English, the names of entities, fields and values the generator wrote are still the English words (in the web `*.messages.ts` files a comment says so: "are still the English words: translate them"). Translate those, in the web files and in the module's own catalogs.
- The schema: `add_migration` with a name that says what changed (the stack file's section "Migrations" says what it needs). Show the user the migration files. In Development the host applies them when it starts; do not apply them any other way without the user.

The stack file links the tutorial that does the same for a ticket tracker with `Ticket` and `Comment`.

## 4. Tests and checks

Give each requirement a test that names it (the stack file's section "Tests" has the form), as the module author guide's section 1 step 4 says. Then run the `checks` skill. Fix the cause of a failure, never the test.
