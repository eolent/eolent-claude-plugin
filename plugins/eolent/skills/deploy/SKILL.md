---
name: deploy
description: Deploy an Eolent application to a test server with its deployment kit (compose file, environment file, migration step, first tenant, backups), and check it there. Use when the user asks to deploy, publish, host or put the application on a server.
---

# Deploy to a test server

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root: the `stack` of its `eolent.json`, or, without that file (a .NET application made before `0.2.0-alpha.5`), `<Name>.slnx` for .NET:

- `dotnet` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `kotlin` (Kotlin / Spring Boot, eolent-kotlin): [kotlin.md](kotlin.md).

## The guide

The application carries its deployment guide: `DEPLOYMENT.md` in its root, with the kit in `deploy/` (`compose.yaml`, `.env.example`, backup and restore scripts). Read it and follow it section by section; it is the authority.

Rules for you:

- **The server is the user's.** Ask which machine, how you reach it (`ssh` host name), and whether you may run commands there. Show every command before it runs. Do not open ports, change firewalls or install system software on it; say what is needed and let the user do it.
- **Secrets stay out of the conversation and out of git.** `deploy/.env` is filled on the server (the guide's settings step). Generate secrets on the server, never paste them into the conversation, and never commit `.env`.
- **Migrations are a deliberate step.** Outside Development the host applies nothing by itself; the guide's `migrate` service does it once, before the host starts. Show the migrations that will run and get the user's yes.
- **The identity provider.** The reference provider of the `start` skill is for local use only. A server needs the user's own provider (or a ZITADEL they run), configured as the stack file says: its access tokens are JWTs with the API's audience and the claims `tenant_id`, `email` and `email_verified`. Often someone else runs it (a company's IT): then say exactly what to ask them for, and create only what the user may create there (the web project's client). Before the browser, check a token with `GET /api/v1/me/access` on the server.

When it runs: the first tenant and the first sign-in, then repeat on the server what the user did locally (sign in, create a record), and go through what the stack file lists to check with the user. The stack file names the guide's sections for each of these steps.
