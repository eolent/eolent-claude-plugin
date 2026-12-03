---
name: start
description: Create a new Eolent multi-tenant application from an empty folder and get it running locally (identity provider, database, first sign-in). Use when the user asks to create, start or set up an Eolent application.
---

# Start a new Eolent application

The user works through you only: they do not type `eolent`, `dotnet` or `gradle` commands themselves. Show each command before you run it, say what it downloads or starts, and let the user approve it. Never install system software (an SDK or JDK, Docker, Node.js) yourself: say what is missing and how to install it, then wait.

**Package signatures.** If a package download, restore or build reports a signature error (the stack file names them; without a stack file, any error the tool calls a signature or trust error), stop and show the user the error. Never turn the signature check off to get past it: that is the user's decision, and the error may be the check doing its job.

This plugin pins Eolent **0.2.0-alpha.3**. Use exactly that version in every command.

## 1. The backend and its stack file

Eolent has two backends. The steps every application goes through are in this file; the commands of one backend are in its **stack file** next to this one. Read the stack file of the chosen backend before section 2 and use its commands wherever this file says "the stack file".

- **.NET** (eolent-dotnet): [dotnet.md](dotnet.md).
- **Kotlin / Spring Boot** (eolent-kotlin): no stack file in this plugin version, because eolent-kotlin has no application generator yet. Say so, point a user who wants to try it by hand to https://github.com/eolent/eolent-kotlin, and offer .NET.

If the user has not said which backend, say that .NET is the one this plugin can create today and continue with it.

## 2. Before anything is created

Run these checks and report all results together:

- The stack file's checks (its runtime, and the tools its migrations need).
- `docker version --format '{{.Server.Version}}'` and `docker compose version`: Docker with Compose v2 runs the database and the identity provider. If the server does not answer, ask the user to start Docker.
- `curl --version`, `jq --version`, `openssl version`, `git --version`: the identity provider's scripts use them.
- `node --version`, only if the user wants the web project: 22 or later.
- The current folder must be empty apart from hidden files (`ls -A`). If it is not, ask the user for an empty folder; do not move or delete their files.
- The application name: one PascalCase word (for example `Tickets`). Ask if the user gave none.

## 3. Create the application in this folder

The stack file's section "Create". It exits 0 when it is done; on another exit code show its output and stop.

The application now has `AGENTS.md` (its rules), `CLAUDE.md` and `.mcp.json`, which starts the application's `eolent` MCP server, pinned to its Eolent version.

## 4. Continue in the application's folder

Claude Code loads a project's `.mcp.json` when a session starts, not during one, so the `eolent` tools are not available yet. Tell the user, in these words or close to them:

> The application is created. To give me its Eolent tools, continue this conversation in this folder: quit Claude Code and run `claude -c` here (in the desktop app, open this folder and continue the conversation). Claude Code will ask you to approve the project's `eolent` MCP server: approve it. Nothing of this conversation is lost.

Stop here and wait. Do not write or edit `.mcp.json` yourself.

## 5. After the user continued

First check the tools: call the `eolent` tool `list_modules`. It must answer for this folder. If the tool is missing, ask the user to approve the `eolent` server (in `/mcp`) or to continue the session in this folder, and wait. Read the stack file again if this is a new session.

Then read the application's `AGENTS.md`, section "Run it locally", and follow it, with these choices. Do the steps below **in this order and all of them**, even when the user asked only for one of them ("sign me in"): each needs the ones before it.

1. **The reference identity provider**: the stack file says where its scripts are. Run `up.sh`, then `bootstrap.sh`, in its `deploy/reference-idp` folder. They pull and start the ZITADEL and PostgreSQL images of the provider with Docker. It is for local use only; its README says what it loosens.
2. **The database**: the `docker run ... postgres:17-alpine` line of "Run it locally".
3. **The first migration, before the host ever runs**: the stack file's section "First migration". Show the user the migration files and say that in Development the host applies them when it starts. Do not apply migrations any other way. Never start the host before this migration exists: a host that starts without a migration builds the tables from the model, and a database made that way cannot be migrated later; the only way out is to drop it with all its data (dry run 1 hit exactly this). If that happened anyway, tell the user what would be lost and ask before you drop anything.
4. **Run the host**: the stack file's section "Run the host", with the environment of the provider's `host-env.sh`, in the background. Wait until `GET /health/ready` answers `{"status":"ready"}`.
5. **Sign in**: `login.sh admin@acme.test` in the provider's folder gives a token, and `GET /api/v1/me/access` with it answers the tenant `Acme`. Show the user that answer.
6. **The web project** (if created with it): the commands the creation printed (`npm install` in `web/`, and the environment file of the provider, which `web-env.sh` in the provider's folder writes). If the host is not on its default address, set `EOLENT_API_URL` to its address. Run `npm run dev` in the background and give the user the address. The user signs in in the browser as `admin@acme.test`; the password is in `.stack/secrets/users.tsv` of the provider's folder. Tell the user where it is; do not print passwords into the conversation.

## 6. Finish

Run the `checks` skill. Then tell the user what runs where (host, web, identity provider, database), how to stop each, and the next steps: `add-module` for their own data, `tenants-and-access` for more tenants, users and permissions.

How to stop each:

- the host and the web project: stop the background processes you started;
- the database: `docker rm -f <the container's name>` (its data goes with it);
- the identity provider: `./up.sh down` in its `deploy/reference-idp` folder, which keeps its data. `./up.sh reset` deletes its data and secrets: say so before proposing it. Do not use `docker compose down` there: the provider's compose project is set up by its scripts.
