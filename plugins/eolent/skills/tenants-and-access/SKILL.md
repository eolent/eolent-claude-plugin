---
name: tenants-and-access
description: Work with tenants, users, roles and permissions in a running Eolent application, and read its audit log (a second tenant, isolation between tenants, a read-only user, who did what). Use when the user asks about tenants, customers, users, roles, permissions, invitations, access or the audit log.
---

# Tenants, users, permissions and the audit log

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root: the `stack` of its `eolent.json`, or, without that file (a .NET application made before `0.2.0-alpha.5`), `<Name>.slnx` for .NET:

- `dotnet` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `kotlin` (Kotlin / Spring Boot, eolent-kotlin): [kotlin.md](kotlin.md).

## 1. Check the tools and the host

Call the `eolent` tool `list_modules`; it must answer for this folder (if not: continue the conversation in the application's folder with `claude -c` and approve the `eolent` server, then come back). The host must be running and `GET /health/ready` must answer `ready`; if not, run it as the application's `AGENTS.md` section "Run it locally" says.

The steps below call the host's HTTP API with tokens from the reference identity provider (`login.sh` in the `deploy/reference-idp` folder the `start` skill set up). With another provider, the user signs in there and the steps are the same API calls. Use the OpenAPI description (`GET /openapi/v1.json`) for the exact shapes; do not guess fields.

## 2. The tasks

Each one is a part of the tutorial the stack file links, which has the exact commands and the answers to expect.

- **A second tenant, and proof that it sees nothing of the first** (part 3): the host operator creates the tenant (`POST /api/v1/tenants` with its first administrator's e-mail), `add-tenant.sh` creates its organisation at the provider, and the new administrator gets `404` for the first tenant's records and `403` when naming the other tenant.
- **Add a person**: two steps, in either order. At the reference provider, `./add-user.sh <e-mail> [organisation]` in its `deploy/reference-idp` folder creates the account in an existing organisation and writes its password to `.stack/secrets/users.tsv`, where `password.sh` reads it (default `Acme`; a new tenant's organisation is `add-tenant.sh`, below). A provider cloned at `v0.2.0-alpha.5` has no `add-user.sh` (this fallback goes when the pin moves, S4 of the gate-run Kotlin 1 fixes plan): there, `./add-tenant.sh <tenant id> <organisation> <e-mail>` with the organisation's own tenant id (the fourth column of its rows in `.stack/secrets/users.tsv`) adds the person and its `users.tsv` row: that script's header at `v0.2.0-alpha.5` says it is safe to run again and changes nothing that exists, skips a user that exists, and refuses an organisation that belongs to another tenant. If it refuses, stop and tell the user. In the application, an administrator invites the same e-mail (`POST /api/v1/users`, or the Users page of the web project) with a role. The person's first sign-in binds the invitation by the verified e-mail; without the invitation the host refuses them. Then tell the user how they sign in: the web project's address, that e-mail, and `./password.sh <e-mail>` in the provider's `deploy/reference-idp` folder for the password (it copies it and prints nothing).
- **A user who may only read** (part 4): an administrator invites the user (`POST /api/v1/users`), creates a role with only the read permission of the entity (`GET /api/v1/permissions` lists them), and assigns it. Show that a create by that user is refused with `403`, and, in the web project, that the create button is not there.
- **The audit entry of a change** (part 6): `GET /api/v1/audit-logs` with filters in the list syntax, for example `?filter[resource.type]=Tracker.Ticket&filter[kind]=create` (a bare `?kind=create` is not a filter and returns every entry), with a token that holds `Audit.AuditLogs.Read`.

Invitations, roles and grants are changes to the user's data: show each call before you make it. Passwords of the reference provider are in `.stack/secrets/users.tsv` of its `deploy/reference-idp` folder; `./password.sh <login>` there puts one on the clipboard and prints nothing. (A provider at `v0.2.0-alpha.5` has no `password.sh`; use the clipboard command the `start` skill gives for it.) Never run it with `--show` and never print a password into the conversation; if it exits with 3 (no clipboard tool), the user runs it with `--show` in their own terminal.
