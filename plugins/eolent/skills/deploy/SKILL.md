---
name: deploy
description: Deploy an Eolent application to a test server with its deployment kit (compose file, environment file, migration step, first tenant, backups), and check it there. Use when the user asks to deploy, publish, host or put the application on a server.
---

# Deploy to a test server

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root:

- `<Name>.slnx` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `settings.gradle.kts` (Kotlin / Spring Boot, eolent-kotlin): no stack file in this plugin version. Say so, keep every step and rule of this file, and take the commands from the application's own `AGENTS.md` where it says "the stack file".

## The guide

The application carries its deployment guide: `DEPLOYMENT.md` in its root, with the kit in `deploy/` (`compose.yaml`, `.env.example`, backup and restore scripts). Read it and follow it section by section; it is the authority.

Rules for you:

- **The server is the user's.** Ask which machine, how you reach it (`ssh` host name), and whether you may run commands there. Show every command before it runs. Do not open ports, change firewalls or install system software on it; say what is needed and let the user do it.
- **Secrets stay out of the conversation and out of git.** `deploy/.env` is filled on the server (section 3 of the guide). Generate secrets on the server, never paste them into the conversation, and never commit `.env`.
- **Migrations are a deliberate step.** Outside Development the host applies nothing by itself; the guide's `migrate` service does it once (section 4). Show the migrations that will run and get the user's yes.
- **The identity provider.** The reference provider of the `start` skill is for local use only. A server needs the user's own provider (or a ZITADEL they run), configured as the application's `AGENTS.md` says under "Sign in in production" and "Known gotchas with identity providers".

When it runs: the first tenant and first sign-in (guide section 5), then repeat on the server what the user did locally (sign in, create a record), and go through the guide's checklist (section 9) with the user. The stack file links the tutorial part that walks through the same guide.
