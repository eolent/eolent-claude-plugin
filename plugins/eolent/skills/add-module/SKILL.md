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

## 1b. Is there an add-on for it already?

Before you design anything, search the docs (`search_docs`, for example "crm", "invoicing", "helpdesk") and the hub's module catalog (`modules/catalog.json`, in the `eolent-docs` folder of the server's documents). An add-on's PRD (`docs/prd/<name>.md`) says what it covers; its own README has an "Install" and a "Use it in an application" section.

- **The test:** put the user's requirements next to the add-on's PRD. If the add-on covers all of them, use it instead of writing the module. If it covers some, use it and write your own module (steps 2 to 4) only for the rest. If several add-ons fit, or you cannot tell, ask the user. In every case tell the user which add-on you use and which requirements it covers, and do not write again what it already does.
- **Install every package of the add-on at the application's exact Eolent version** (the stack file says how: the backend's own packages, and for a web project the npm package `@eolent/<name>`, for example `npm install @eolent/crm@0.2.0-alpha.19`). Do not trust `npm view @eolent/<name> version`: a prerelease is published under the dist-tag `next`, and `latest` can still show a placeholder (`0.0.0-reserve.0`) that has no screens. A placeholder on `latest` does not mean the screens do not exist.
- With a web project, use the add-on's screens (the add-on's `docs/using.md` says how to register them) and do not write screens of your own for what the add-on already has.
- Then do the migration and the checks of steps 3 and 4 below.

## 1c. A design folder

When the user names a **design folder** (its `README.md` starts with `Design format: 1`; [its format](../design-app/design-format.md)), it replaces the interview of section 2, not the user's yes:

1. Run `node <the design-app skill's folder>/check-design.mjs <design folder> --for-build`. If it reports problems, show them and stop.
2. Build one module at a time, in the design's build order. A module listed under *Needs* must exist first, an add-on must be installed (section 1b). The design has compared the add-ons already: keep its decision, and speak up only when the pinned version does not have what it counts on.
3. Copy `prd/<Module>.md` and `erd/<Module>.md` to the application's `docs/prd/` and `docs/erd/`. From then on the copies are the application's own: a change is made there. Read `gaps.md` too: what it proposes for this module is part of the work.
4. Make a **build plan** and show it in one message: for each entity the fields with the generator's types, its delete, and what is generated; then **for every requirement how it is met**: generated, code of your own (which rule, and where it is enforced), or not possible in the pinned version. Check with `search_docs` what the design assumes about the platform: the hub it was written from can be ahead of this version. Say every place where Eolent's rules force something else than the design says. **No requirement is left out silently.**
   The plan also lists, each with its check and its test:
   - **a rule between records** ("no two loans share a day", "never above the budget"): every action that can break it, not only the first one: creating, approving, changing, moving, doing it earlier or later than planned, doing it when it is already over;
   - **records made from other records** (a month's plan from regular slots, invoices from a contract): what happens to the ones already made when the source is changed, ends, or the making runs again;
   - **every message**: each way the change it tells about can come, a second run included. Nobody is left untold, and nobody is told twice.
5. Get a yes, then go on with section 3. Ask only what the design does not answer; note such a question for the user, because the design should have had it.

At the end of section 4 show the list of requirements once more, each with the test that names it. A requirement without a test, or not built, is named as such. Say as well what the tests do not prove: the generated ones use an in-memory database, so a unique index and two people acting at the same moment are proved only against the real one.

**A test against a real database** follows three rules. It starts its own database container (Testcontainers). It takes the connection string from that container and from nowhere else; without Docker the test fails. When it also starts the application (to try the migrations, for example), it must pass that connection string to it: with .NET as `APP_CONNECTION`, because an application started without it connects to `localhost:5432`, which can be another project's database.

## 2. Before code: what and why

Follow the order of the hub's module author guide, https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md, section 1:

1. Write down with the user what the module must do as short numbered requirements (`- **T1.** ...`), each one testable. For a small application one file `docs/prd/<module>.md` is enough.
2. Write the data design next to it (`docs/erd/<module>.md`): entities, fields and types, which entity belongs to which, what must be unique. Every entity is tenant-scoped unless the user says otherwise. For a field with only a few values (a status, a priority, a category), ask the user which kind it is and write that down:
   - **fixed values the code relies on** ("a new ticket starts Open"): a string field with a list of codes and, if wanted, a default. Adding a value later is a change of the code; renaming or removing one also needs a migration that updates the rows holding the old code;
   - **a list each tenant manages** (categories, ticket types): an entity of its own that the other entity refers to.

   The stack file's section "Fixed values and lists" says what each backend generates for these.
3. **Deletes.** For each entity ask: "Can a record be deleted, and if so should the delete be undoable?" The default is yes, undoable: a delete then keeps the row hidden (on .NET, a person who may restore gets an Undo message with the screens, and a person with `Restore` or `Purge` gets a _Deleted_ list; the Kotlin stack file says what its screens lack in the pinned release) until the retention period (30 days, the operator's setting `Jobs.SoftDelete.RetentionDays`) purges it. Write the answer in the data design. Plan a hard delete (the row is gone at once, no restore) only when the user says deletes need not be undoable, for example for a join table or a cache; a record that holds business data is not one, so say so before you accept it. Say plainly that the old values of a deleted record stay in the audit log after a purge. Legal hold and a retention period per entity are paid features that no skill sets: if the user asks for either, stop and tell them.
4. Show all of it to the user and get a yes before you generate anything.

Use `search_docs` and `read_doc` of the `eolent` server for the rules (tenancy, permissions, money, numbers, events) instead of guessing an API.

## 3. Generate

- A new module: the tool `add_module` (name, first entity and its fields). Another entity in a module: `add_entity`. `get_module_guide` gives the module's own rules afterwards.
- The screens, if the application has a web project: the UI option of `add_module` or `add_entity` (`--ui` of the commands), then `sync_web_client`; the web project needs `npm install` once.
- A field that refers to another entity (a comment's ticket): the stack file's section "Reference fields". A reference can be required; the stack file says what is then checked. With screens, the referred entity's screen also gets a section with the rows that refer to it; if the report asks you to add a line to a screen that was changed by hand, add it.
- A secret that belongs to a row (a password per source system, a token per environment): the field type `secret` (`add_module` or `add_entity`), never a `string`. Its name ends in `Password`, `Secret`, `Token`, `ApiKey` or `PrivateKey`, and `required` is its only option; the tool checks both and refuses the call otherwise. It is written and never read back: a read shows `<name>IsSet`. The screens cannot be generated for such an entity yet: make that call without the UI option, also an `add_module` whose first entity has the secret. The module's other entities can still get screens from their own `add_entity` calls. If the tool does not know the type, its Eolent version is too old: say so and ask the user how to go on, and do not store the secret as an ordinary field.
- With screens, translate right after generating: in each culture of the catalogs other than English, the names of entities, fields and values the generator wrote are still the English words (in the web `*.messages.ts` files a comment says so: "are still the English words: translate them"). Translate those, in the web files and in the module's own catalogs.
- Deletes: an entity the user wants to delete from gets `delete` and, by default, a delete that can be undone (the stack file says how; the tool or command also writes the `Restore` and `Purge` permissions and, with screens, the Undo and the _Deleted_ list where the stack file says the screens have them). Add `hardDelete` (`--hard-delete`) only when the user said no to undoable deletes. An entity of an application that exists, whose delete removes the row for good, can be converted: offer `soft_delete_entity` (`eolent entity soft-delete <Module> <Entity>`), and run it only on the user's yes, after you have said what the command prints first: from now on a delete keeps the row (it is hidden and can be restored or purged). It converts the delete the entity already has and adds none. The migration that adds the columns is the stack file's section "Deletes" (on .NET you add it with `add_migration`, on Kotlin the command writes it itself, so do not add another); show it to the user before the host applies it. Give `Restore` and `Purge` to roles the user names (the tenant administrator holds both): see the `tenants-and-access` skill.
- The schema: `add_migration` with a name that says what changed (the stack file's section "Migrations" says what it needs). Show the user the migration files. In Development the host applies them when it starts; do not apply them any other way without the user.

The stack file links the tutorial that does the same for a ticket tracker with `Ticket` and `Comment`.

## 4. Tests and checks

For an undoable delete, the generated tests cover the delete, the restore and the permissions; add a test of your own for a rule of the module that the filter changes (a unique value stays held by a deleted row, so a new row with the same value is refused with `409` until the deleted one is purged: say this to the user, a person with `Purge` can free the value at once).

Give each requirement a test that names it (the stack file's section "Tests" has the form), as the module author guide's section 1 step 4 says. Then run the `checks` skill. Fix the cause of a failure, never the test.
