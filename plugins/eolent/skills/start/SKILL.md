---
name: start
description: Create a new Eolent multi-tenant application from an empty folder and get it running locally (identity provider, database, first sign-in). Use when the user asks to create, start or set up an Eolent application.
---

# Start a new Eolent application

The user works through you only: they do not type `eolent` or `dotnet` commands themselves. Show each command before you run it, say what it downloads or starts, and let the user approve it. Never install system software (the .NET SDK, Docker, Node.js) yourself: say what is missing and how to install it, then wait.

**Package signatures.** If a restore, build or tool reports a NuGet signature error (`NU3004`, `NU3018`, `NU3028`, `NU3037` or any other `NU30xx`), stop and show the user the error. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false` or otherwise turn the check off to get past it: that is the user's decision, and the error may be the check doing its job.

This plugin pins Eolent **0.2.0-alpha.2**: the templates `Eolent.Templates@0.2.0-alpha.2` and the command line `Eolent.Cli@0.2.0-alpha.2`. Use exactly that version in every command below.

The source of these steps is the getting-started page of eolent-dotnet: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/getting-started.md. When a step here and that page disagree, the page wins; tell the user.

## 1. The backend

If the user has not said which backend: the .NET backend is the one with a generator today. The Kotlin/Spring Boot backend (eolent-kotlin) has no application generator yet; say so, and point a user who wants to try it by hand to https://github.com/eolent/eolent-kotlin. Then continue with .NET.

## 2. Before anything is created

Run these checks and report all results together:

- `dotnet --version`: 10.0 or later is needed (`dnx` comes with the .NET 10 SDK). If it is missing or older, give https://dotnet.microsoft.com/download and stop.
- `docker version --format '{{.Server.Version}}'` and `docker compose version`: Docker with Compose v2 runs the database and the identity provider. If the server does not answer, ask the user to start Docker.
- `curl --version`, `jq --version`, `openssl version`, `git --version`: the identity provider's scripts use them.
- `node --version`, only if the user wants the web project: 22 or later.
- `dotnet ef --version`: the migrations need the `dotnet-ef` tool. If it is missing, propose `dotnet tool install --global dotnet-ef` now and wait for the answer before you create the application: the `eolent` server that later runs the migrations starts with the session of step 4, and only sees a tool that was on the `PATH` when that session started. Global tools go to `~/.dotnet/tools` (`%USERPROFILE%\.dotnet\tools` on Windows); if `dotnet ef` is still not found after the install, that folder is not on the `PATH`: say so and let the user add it.
- The current folder must be empty apart from hidden files (`ls -A`). If it is not, ask the user for an empty folder; do not move or delete their files.
- The application name: one PascalCase word (for example `Tickets`). Ask if the user gave none.

## 3. Create the application in this folder

```bash
dotnet new install Eolent.Templates@0.2.0-alpha.2
DOTNET_NUGET_SIGNATURE_VERIFICATION=true dnx Eolent.Cli@0.2.0-alpha.2 --yes new <Name> --here   # add --web for the web project
```

The first command adds the Eolent templates to the user's `dotnet new` list. The second downloads `Eolent.Cli` from nuget.org (`--yes` answers `dnx`'s download question; the variable makes NuGet check the package's signature, which it skips on some platforms otherwise) and creates the application in the current folder. Set the variable only on this command: later `eolent` commands from the shell run without it (see the `add-module` skill). It exits 0 when it is done; on another exit code show its output and stop.

The application now has `AGENTS.md` (its rules), `CLAUDE.md` and `.mcp.json`, which starts the `eolent` MCP server with `dnx Eolent.Cli@0.2.0-alpha.2 --yes mcp`.

## 4. Continue in the application's folder

Claude Code loads a project's `.mcp.json` when a session starts, not during one, so the `eolent` tools are not available yet. Tell the user, in these words or close to them:

> The application is created. To give me its Eolent tools, continue this conversation in this folder: quit Claude Code and run `claude -c` here (in the desktop app, open this folder and continue the conversation). Claude Code will ask you to approve the project's `eolent` MCP server: approve it. Nothing of this conversation is lost.

Stop here and wait. Do not write or edit `.mcp.json` yourself.

## 5. After the user continued

First check the tools: call the `eolent` tool `list_modules`. It must answer for this folder. If the tool is missing, ask the user to approve the `eolent` server (in `/mcp`) or to continue the session in this folder, and wait.

Then read the application's `AGENTS.md`, section "Run it locally", and follow it, with these choices. Do the steps below **in this order and all of them**, even when the user asked only for one of them ("sign me in"): each needs the ones before it.

1. **The reference identity provider.** It lives in the eolent-dotnet repository. Propose cloning it at the pinned tag, outside the application folder (ask where; for example `$HOME/eolent-dotnet-0.2.0-alpha.2`):

   ```bash
   git clone --depth 1 --branch v0.2.0-alpha.2 https://github.com/eolent/eolent-dotnet "$HOME/eolent-dotnet-0.2.0-alpha.2"
   ```

   Then `up.sh` and `bootstrap.sh` in its `deploy/reference-idp` folder. They pull and start the ZITADEL and PostgreSQL images of the provider with Docker. It is for local use only; its README says what it loosens.
2. **The database**: the `docker run ... postgres:17-alpine` line of "Run it locally".
3. **The first migration, before the host ever runs**: first `dotnet restore` in the application's folder (show the command and wait for the user's yes, like the other commands; it downloads packages from nuget.org; run it without `DOTNET_NUGET_SIGNATURE_VERIFICATION`, like every command after creation; an `NU30xx` error stops you, as "Package signatures" above says): on a fresh application `add_migration` fails with "Unable to retrieve project metadata" until the project is restored (dry run 3; an eolent-dotnet fix is pending). Then the `eolent` tool `add_migration` with the name `Initial`. Show the user the files it wrote under `src/<Name>.Host/Migrations/` and say that in Development the host applies them when it starts. Do not apply migrations any other way. Never start the host before this migration exists: a host that starts without a migration builds the tables from the model, and a database made that way cannot be migrated later; the only way out is to drop it with all its data (getting-started, step 5: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/getting-started.md#5-run-it-and-sign-in; dry run 1 hit exactly this). If that happened anyway, tell the user what would be lost and ask before you drop anything.
4. **Run the host** with the environment of `host-env.sh`, as "Run it locally" shows, in the background. On macOS port 5000 is usually taken by the AirPlay Receiver; if it is, set `ASPNETCORE_URLS=http://127.0.0.1:5190` (the port of the getting-started page) and use that address from then on (for the web project too, `EOLENT_API_URL`). Wait until `GET /health/ready` answers `{"status":"ready"}`.
5. **Sign in**: `login.sh admin@acme.test` gives a token, and `GET /api/v1/me/access` with it answers the tenant `Acme`. Show the user that answer.
6. **The web project** (if created with `--web`): the commands `eolent new` printed (`npm install` in `web/`, and the environment file of the provider, which `web-env.sh` in the provider's folder writes). Run `npm run dev` in the background and give the user the address. The user signs in in the browser as `admin@acme.test`; the password is in `deploy/reference-idp/.stack/secrets/users.tsv` of the clone. Tell the user where it is; do not print passwords into the conversation.

## 6. Finish

Run the `checks` skill. Then tell the user what runs where (host, web, identity provider, database), how to stop each, and the next steps: `add-module` for their own data, `tenants-and-access` for more tenants, users and permissions.

How to stop each:

- the host and the web project: stop the background processes you started;
- the database: `docker rm -f <the container's name>` (its data goes with it);
- the identity provider: `./up.sh down` in its `deploy/reference-idp` folder, which keeps its data. `./up.sh reset` deletes its data and secrets: say so before proposing it. Do not use `docker compose down` there: the provider's compose project is set up by its scripts.
