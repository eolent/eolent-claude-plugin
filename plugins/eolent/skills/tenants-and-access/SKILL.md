---
name: tenants-and-access
description: Work with tenants, users, roles and permissions in a running Eolent application, and read its audit log (a second tenant, isolation between tenants, a read-only user, who did what). Use when the user asks about tenants, customers, users, roles, permissions, invitations, access or the audit log.
---

# Tenants, users, permissions and the audit log

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root:

- `<Name>.slnx` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `settings.gradle.kts` (Kotlin / Spring Boot, eolent-kotlin): no stack file in this plugin version. Say so, keep every step and rule of this file, and take the commands from the application's own `AGENTS.md` where it says "the stack file".

## 1. Check the tools and the host

Call the `eolent` tool `list_modules`; it must answer for this folder (if not: continue the conversation in the application's folder with `claude -c` and approve the `eolent` server, then come back). The host must be running and `GET /health/ready` must answer `ready`; if not, run it as the application's `AGENTS.md` section "Run it locally" says.

The steps below call the host's HTTP API with tokens from the reference identity provider (`login.sh` in the `deploy/reference-idp` folder the `start` skill set up). With another provider, the user signs in there and the steps are the same API calls. Use the OpenAPI description (`GET /openapi/v1.json`) for the exact shapes; do not guess fields.

## 2. The tasks

Each one is a part of the tutorial the stack file links, which has the exact commands and the answers to expect.

- **A second tenant, and proof that it sees nothing of the first** (part 3): the host operator creates the tenant (`POST /api/v1/tenants` with its first administrator's e-mail), `add-tenant.sh` creates its organisation at the provider, and the new administrator gets `404` for the first tenant's records and `403` when naming the other tenant.
- **A user who may only read** (part 4): an administrator invites the user (`POST /api/v1/users`), creates a role with only the read permission of the entity (`GET /api/v1/permissions` lists them), and assigns it. Show that a create by that user is refused with `403`, and, in the web project, that the create button is not there.
- **The audit entry of a change** (part 6): `GET /api/v1/audit-logs` with filters in the list syntax, for example `?filter[resource.type]=Tracker.Ticket&filter[kind]=create` (a bare `?kind=create` is not a filter and returns every entry), with a token that holds `Audit.AuditLogs.Read`.

Invitations, roles and grants are changes to the user's data: show each call before you make it. Passwords of the reference provider are in `.stack/secrets/users.tsv` of its folder; tell the user where they are, do not print them into the conversation.
