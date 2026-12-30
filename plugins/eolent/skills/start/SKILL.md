---
name: start
description: Create a new Eolent multi-tenant application from an empty folder and get it running locally (identity provider, database, first sign-in). Use when the user asks to create, start or set up an Eolent application.
---

# Start a new Eolent application

The user works through you only: they do not type `eolent`, `dotnet` or `gradle` commands themselves. Show each command before you run it, say what it downloads or starts, and let the user approve it. Never install system software (an SDK or JDK, Docker, Node.js) yourself: say what is missing and how to install it, then wait.

**Package signatures.** If a package download, restore or build reports a signature error (the stack file names them; without a stack file, any error the tool calls a signature or trust error), stop and show the user the error. Never turn the signature check off to get past it: that is the user's decision, and the error may be the check doing its job.

**Only this application's database.** The application uses the development database that it starts itself, and nothing else. If another database answers on its port, do not connect to it, and never create a database in a container this application did not start. Never change an application's or the platform's tables by hand (SQL in `psql`, `mysql` or any other client) to make a step work. A failed sign-in, migration or check is an error to show the user, not something to patch in the database.

This plugin pins Eolent **0.2.0-alpha.19**. Use exactly that version in every command.

## 1. The backend and its stack file

Eolent has two backends. The steps every application goes through are in this file; the commands of one backend are in its **stack file** next to this one. Read the stack file of the chosen backend before section 2 and use its commands wherever this file says "the stack file".

- **.NET** (eolent-dotnet): [dotnet.md](dotnet.md).
- **Kotlin / Spring Boot** (eolent-kotlin): [kotlin.md](kotlin.md).

If the user has not said which backend, ask: .NET or Kotlin. Both give the same API, platform modules and web project; the choice is the language and runtime the user's team works in. Do not pick for them.

## 1b. A design folder

When the user names a **design folder** (`<app>-design/`, written by the `design-app` skill; its `README.md` starts with `Design format: 1`), read its `README.md` and `questions.md`, and run its check first: `node <the design-app skill's folder>/check-design.mjs <design folder> --for-build`. If it reports problems, show them and stop: an open question is the user's to answer, never yours. Then do not ask again what the design says:

- the application's name (`Name:`) and one organisation or several (`Organisations:`; `one` is `single`, `several` is `multi`); say which you use, and on Kotlin still say what section 2 says about changing it later;
- how people will sign in (`Sign-in:`): it says what the company uses, not that it is set up. This skill sets up the reference identity provider all the same;
- the web project: create it, unless the design says that the application has no screens.

The design names no backend: ask. The design folder stays where it is, next to the application's folder. Its modules are built afterwards with `add-module`, in its build order; say so in section 6 instead of the general next steps.

## 2. Before anything is created

Run these checks, ask these questions, and report all results together:

- The stack file's checks (its runtime, and the tools its migrations need).
- `docker version --format '{{.Server.Version}}'` and `docker compose version`: Docker with Compose v2 runs the database and the identity provider. If the server does not answer, ask the user to start Docker.
- `curl --version`, `jq --version`, `openssl version`, `git --version`: the identity provider's scripts use them.
- `node --version`, only if the user wants the web project: the stack file's checks say which version.
- The current folder must be empty apart from hidden files (`ls -A`). If it is not, ask the user for an empty folder; do not move or delete their files.
- **One organisation or several**: ask whether more than one organisation (customer, company) will use the application. The answer is the application's tenancy, and the stack file's "Create" passes it: `multi` for several (tenants, host operators, the `tenants-and-access` skill's second tenant), `single` for one. If the user is unsure or wants to try tenants, choose `multi`. Tell the user that on Kotlin a `single` application cannot become `multi` later until step K-S5 of Eolent's plan is released, so before that a different answer means a new application; on .NET a `single` application can become `multi` later ("From one organisation to many tenants" in its `DEPLOYMENT.md`).
- The application name: one PascalCase word (for example `Tickets`). Ask if the user gave none.
- How people will sign in: this skill sets up the reference identity provider. Ask the user whether their company signs people in with a service or proxy of its own (a session cookie, its own permission service, groups that should become roles). If it does, read the hub's guide [Using your company's sign-in and permission services](https://github.com/eolent/eolent/blob/main/docs/company-sign-in-and-permission-services.md) with them first: it says which case they are in, and its section 3 names the command line's option for a web project behind their proxy. Do not configure their services from memory.

## 3. Create the application in this folder

The stack file's section "Create". It exits 0 when it is done; on another exit code show its output and stop.

The application now has `AGENTS.md` (its rules), `CLAUDE.md` and `.mcp.json`, which starts the application's `eolent` MCP server, pinned to its Eolent version.

## 4. Continue in the application's folder

Claude Code loads a project's `.mcp.json` when a session starts, not during one, so the `eolent` tools are not available yet. Tell the user, in these words or close to them:

> The application is created. To give me its Eolent tools, continue this conversation in this folder: quit Claude Code and run `claude -c` here (in the desktop app, open this folder and continue the conversation). Claude Code will ask you to approve the project's `eolent` MCP server: approve it. Nothing of this conversation is lost.

In GitHub Copilot CLI, the user continues the same way. Copilot CLI reads a folder's `.mcp.json` only once the folder is trusted: tell the user to trust this folder when Copilot asks, or the session runs without the `eolent` tools.

Stop here and wait. Do not write or edit `.mcp.json` yourself.

## 5. After the user continued

First check the tools: call the `eolent` tool `list_modules`. It must answer for this folder. If the tool is missing, ask the user to approve the `eolent` server (in `/mcp`) or to continue the session in this folder, and wait. Read the stack file again if this is a new session.

Then read the application's `AGENTS.md`, section "Run it locally", and follow it, with these choices. Do the steps below **in this order and all of them**, even when the user asked only for one of them ("sign me in"): each needs the ones before it.

1. **The reference identity provider**: the stack file says where its scripts are. Run `up.sh`, then `bootstrap.sh`, in its `deploy/reference-idp` folder. They pull and start the ZITADEL and PostgreSQL images of the provider with Docker. It is for local use only; its README says what it loosens.
2. **The database**: the stack file's section "The database". Then check that the container publishing the database's port is the one this application started, by its id: the id that `docker run -d` printed, or the ids that `docker compose ps -q` lists in the application's root, must include the id that `docker ps -q --no-trunc --filter publish=<port>` prints. Anything else ("port is already allocated", no id, another id) means the port was already taken: stop and tell the user what holds it (`docker ps --filter publish=<port>` shows its name and image), and do not stop it yourself. The stack file or the application's `AGENTS.md` says how to give the database another port; if neither does, ask the user.
3. **The first migration, before the host ever runs**: the stack file's section "First migration" says what this backend needs before the first start, and why. Show the user any migration files and say that in Development the host applies them when it starts. Do not apply migrations any other way.
4. **Run the host**: the stack file's section "Run the host", with the environment of the provider's `host-env.sh`, in the background. Wait until `GET /health/ready` answers `{"status":"ready"}`.
5. **Sign in**: `login.sh admin@acme.test` in the provider's folder (`deploy/reference-idp` of the eolent-dotnet clone, where all its scripts and `.stack/secrets/` are) gives a token, and `GET /api/v1/me/access` with it answers the tenant `Acme`. Show the user that answer.
6. **The web project** (if created with it): the commands the creation printed (`npm install` in `web/`, and the environment file of the provider, which `web-env.sh` in the provider's folder writes). If the host is not on its default address, set `EOLENT_API_URL` to its address. Run `npm run dev` in the background and give the user the address. The user signs in in the browser at that address (the web project, not the provider's own pages) as `admin@acme.test`. For the password, run `./password.sh admin@acme.test` in the provider's `deploy/reference-idp` folder (show it first): it puts the password on the clipboard, replacing what the user had copied, and prints nothing; say so before you run it. If it exits with 3 (no clipboard tool on this machine), tell the user to run `./password.sh admin@acme.test --show` in their own terminal. Never pass `--show` yourself and never print a password into the conversation.

## 6. Finish

Run the `checks` skill. Then tell the user what runs where (host, web, identity provider, database), how to sign in (the web project's address and `admin@acme.test`; for the password, `./password.sh admin@acme.test` in the provider's folder), how to stop each, and the next steps: `add-module` for their own data, `tenants-and-access` for more tenants, users and permissions.

How to stop each:

- the host and the web project: stop the background processes you started;
- the database: `docker rm -f <the container's name>` (its data goes with it);
- the identity provider: `./up.sh down` in its `deploy/reference-idp` folder, which keeps its data. `./up.sh reset` deletes its data and secrets: say so before proposing it. Do not use `docker compose down` there: the provider's compose project is set up by its scripts.
