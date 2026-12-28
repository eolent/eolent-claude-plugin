---
name: tenants-and-access
description: Work with tenants, users, roles and permissions in a running Eolent application, make records visible only to their owner or department, and read its audit log (a second tenant, isolation between tenants, a read-only user, people who see only their own records, who did what). Use when the user asks about tenants, customers, users, roles, permissions, invitations, access, departments, "only see their own" records or the audit log.
---

# Tenants, users, permissions and the audit log

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root: the `stack` of its `eolent.json`, or, without that file (a .NET application made before `0.2.0-alpha.5`), `<Name>.slnx` for .NET:

- `dotnet` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `kotlin` (Kotlin / Spring Boot, eolent-kotlin): [kotlin.md](kotlin.md).

## 1. Check the tools and the host

Call the `eolent` tool `list_modules`; it must answer for this folder (if not: continue the conversation in the application's folder with `claude -c` and approve the `eolent` server, then come back). The host must be running and `GET /health/ready` must answer `ready`; if not, run it as the application's `AGENTS.md` section "Run it locally" says.

The steps below call the host's HTTP API with tokens from the reference identity provider (`login.sh` in the `deploy/reference-idp` folder the `start` skill set up). With another provider, the user signs in there and the steps are the same API calls. Use the OpenAPI description (`GET /openapi/v1.json`) for the exact shapes; do not guess fields.

If the provider's folder is a clone at an older tag (`git -C <clone> describe --tags` says less than `v0.2.0-alpha.6`), it has no `add-user.sh` or `password.sh`: propose cloning again at `v0.2.0-alpha.6` with the `start` skill's clone command (in a new folder; the old stack keeps its users) and do not improvise the old scripts' steps.

## 2. The tasks

Each one is a part of the tutorial the stack file links, which has the exact commands and the answers to expect.

- **A second tenant, and proof that it sees nothing of the first** (part 3): the host operator creates the tenant (`POST /api/v1/tenants` with its first administrator's e-mail), `add-tenant.sh` creates its organisation at the provider, and the new administrator gets `404` for the first tenant's records and `403` when naming the other tenant.
- **Add a person**: two steps, in either order. At the reference provider, `./add-user.sh <e-mail> [organisation]` in its `deploy/reference-idp` folder creates the account in an existing organisation and writes its password to `.stack/secrets/users.tsv`, where `password.sh` reads it (default `Acme`; a new tenant's organisation is `add-tenant.sh`, below). In the application, an administrator invites the same e-mail (`POST /api/v1/users`, or the Users page of the web project) with a role. The person's first sign-in binds the invitation by the verified e-mail; without the invitation the host refuses them. Then tell the user how they sign in: the web project's address, that e-mail, and `./password.sh <e-mail>` in the provider's `deploy/reference-idp` folder for the password (it copies it and prints nothing).
- **A user who may only read** (part 4): an administrator invites the user (`POST /api/v1/users`), creates a role with only the read permission of the entity (`GET /api/v1/permissions` lists them), and assigns it. Show that a create by that user is refused with `403`, and, in the web project, that the create button is not there.
- **Who may restore or purge deleted records**: an entity with an undoable delete has the permissions `<Module>.<Plural>.Restore` and `.Purge` (`GET /api/v1/permissions` lists them). On the backend and screens of the pinned release, a person with `Restore` gets Undo after a delete, the _Deleted_ list and a Restore button (on Kotlin only once the entity's web definition says `softDelete: true`, see the `add-module` stack file); `Purge` alone gets the list and a Purge button (an immediate, final removal, for a privacy request) but cannot restore; a person with neither gets the plain delete. The tenant administrator holds both; give them to other roles only as the user names them, as in the read-only role above.
- **The audit entry of a change** (part 6): `GET /api/v1/audit-logs` with filters in the list syntax, for example `?filter[resource.type]=Tracker.Ticket&filter[kind]=create` (a bare `?kind=create` is not a filter and returns every entry), with a token that holds `Audit.AuditLogs.Read`.

- **People see only their own records** (own records, hub ADR 0034): see the section below.

Invitations, roles and grants are changes to the user's data: show each call before you make it. Passwords of the reference provider are in `.stack/secrets/users.tsv` of its `deploy/reference-idp` folder; `./password.sh <login>` there puts one on the clipboard and prints nothing. Never run it with `--show` and never print a password into the conversation; if it exits with 3 (no clipboard tool), the user runs it with `--show` in their own terminal.

## 3. Own records: people see only what is theirs

Use this when the user says that some people must see only their own records, or only their department's ("each salesperson sees their own deals", "legal sees the legal contracts"). It is a rule of one entity, on top of the tenant's isolation; it is not a role.

**Check first** that the application's version has it: the command line of the stack file must list `--owned` under `entity add`, taking the value `person` or `department` (run `entity add --help` and read the line; a flag with no value or other values is not this feature). If it does not, the application was made by an Eolent release older than the plugin's pin (`0.2.0-alpha.17` lists `--owned`) and has no own records: stop, tell the user that the application needs `0.2.0-alpha.17` or later, and ask before changing a pin.

**Ask, in one message, and wait** (the answers are the user's, not yours):

1. **Whose is a record?** *A person's* (the one who created it) or *a department's* (a group such as legal or sales, which the application keeps; a person may be in several). For a department's, tell the user which department a new record gets: the one the person belongs to when it is only one; when a person is in several, the form asks and the API call must name the department (`departmentId`), otherwise it is refused with `400`; only a holder of `WriteAll` may name a department they are not in.
2. **Who sees everything?** The entity then has two permissions of its own: `ReadAll` (see all the entity's records) and `WriteAll` (change or give away any, and name another owner or department on create). Which role gets which (a head of department, an auditor)? Everyone else sees and changes only what is theirs.
3. **The records that exist already.** They have no owner: only a holder of `ReadAll` sees them, until someone with `WriteAll` gives them away. Say so and ask who should do that.
4. **Which departments,** and who is in them. Departments are kept by the application's administrators (the Departments page, or `POST /api/v1/departments`); a department is deactivated, never deleted; mapping sign-in groups to departments automatically is a paid add-on, not part of this.
5. **Unique values** (a contract number, an e-mail). A unique rule is not narrowed by the owner: it holds across the whole tenant, so a person who types a number that someone else's hidden record has gets `409`, and thereby learns that the number exists (and nothing else about the record). Ask whether that is acceptable. If it is not, the unique key must be scoped to the owner or department by hand (a unique index that includes the owner column), which the generator does not do: say so and do not promise it.

**Stop here.** These questions end your turn. If the answers cover only some of them, ask for the rest in one short message and wait again; never fill a gap with a default of your own. Do not generate anything before the answers have come.

**Then:**

1. Add the entity by running the stack file's command line yourself, with `--owned person` or `--owned department` (the `eolent` tool's `add_entity` does not take the option yet, so do not call it for this). An entity that exists already cannot be changed to owned by the tool: say so, and offer a new entity or a change written by hand from the module's `AGENTS.md`.
2. Create the departments and their members, grant `ReadAll` and `WriteAll` to the roles the user named, and invite the people. A role that sees every record also needs `Identity.Departments.Read` (and `Identity.Users.Read` for a person-owned entity), or the screens show the owner as an id instead of a name.
3. **Show it working with three people**, through the API and in the web project: a person in the department sees and opens its records; a person in another department gets the list without them and `404` for one of them by address, and, if the entity has files (the `add-attachments` skill), `404` for its files; a holder of `ReadAll` sees all; the Excel export of the person who sees little has only their rows. Show each call before you make it. Include a repeat of a unique value by a person in another department: it must answer `409` with a message the form shows (not `500`, not "Something went wrong"); if it does not, say so and fix the application's error and its texts instead of promising it.
**Never delete or weaken a test the generator wrote** to make the build pass: when a generated test fails, find out why, narrow it to what is true, and tell the user what you changed and what the test no longer checks (a test that the department cannot be changed without `WriteAll` is the rule itself).

4. Tell the user what holds and what does not: a record someone cannot see is "not found", not "forbidden"; a repeated unique value (a contract number) still answers `409` even when the other record is hidden, so it tells a person that the number exists (and nothing else), as the user accepted in question 5; events and webhooks carry every record (they are not narrowed); the audit entries of an owned entity are visible only to those who hold its `ReadAll`; code that changes records with no caller (an import, a job) must say so (`AmbientRecordScope` in .NET, `RecordScopes.runAsSystem` in Kotlin).
