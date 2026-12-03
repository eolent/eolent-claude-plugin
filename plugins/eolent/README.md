# Eolent plugin for Claude Code

Skills that let you create and extend an [Eolent](https://eolentislabs.com/eolent/) multi-tenant application by talking to Claude Code: start a new application from an empty folder, add a module or an entity, work with tenants, users and permissions, deploy to a test server, and run the checks. Alpha: it pins Eolent `0.2.0-alpha.4`.

## Install

You need Claude Code, `git` (Claude Code clones the marketplace with it), the .NET 10 SDK, Docker with Compose v2, Node.js 22 or later for the web project, and `curl`, `jq` and `openssl` (the identity provider's scripts use them); the `dotnet-ef` tool too, which the `start` skill offers to install. The skill checks all of them before it creates anything and says what is missing. No GitHub account is needed: the repository is public.

```text
/plugin marketplace add eolent/eolent-claude-plugin
/plugin install eolent@eolent
```

On Claude Code 2.1.275 or later one step also works: `/plugin install eolent --marketplace eolent/eolent-claude-plugin`. Then, in an empty folder, ask for an application ("Create an Eolent application called Tickets with the web project, and get it running").

## Skills

| Skill | What it does |
|---|---|
| `start` | Checks the .NET 10 SDK, Docker and the other tools; creates the application in the current folder; asks you to continue the conversation there so the application's `eolent` MCP server loads; starts the reference identity provider and the database; adds the first migration; runs the host and signs in |
| `add-module` | Requirements and data design first, then the `eolent` tools (`add_module`, `add_entity`, `add_migration`), tests named after the requirements, checks |
| `tenants-and-access` | A second tenant and its isolation, a read-only user, the audit log |
| `deploy` | The application's own deployment guide, step by step, on a server you name |
| `checks` | Build, tests, the manifest check; what a failure means |
| `rebuild-from-description` | Builds an Eolent application that replaces an existing one, from a description in the [description format](skills/rebuild-from-description/description-format.md): checks the description, `start`, `add-module` per module with legacy identifiers, tenants, a repeatable load from a copy of the old database with a counts-and-totals check, `checks`. **Untried**: not run in a real session yet; the load is hand work in this version |
| `validate-description` | Checks a description folder against the format (shape and completeness, not truth) with a script; for the describer before the owner's review, and as step 1 of `rebuild-from-description` |
| `export-sample` | Exports a few rows of every table a module takes over, **closed** under the description's references, from a read-only copy of the old database or from the running old application in your browser (Claude in Chrome), with personal data masked by default and secrets left out; a script checks it. For showing data early in a development or demo installation, not the migration. **Untried** on a real application |

Each skill has its steps in `SKILL.md` and the commands of one backend in a stack file next to it. This version has the .NET backend (eolent-dotnet). The Kotlin / Spring Boot backend (eolent-kotlin) gets its stack files once it has an application generator; until then the skills say so and, inside a Kotlin application, follow its own `AGENTS.md`.

## What it runs, downloads and sends

The plugin itself is Markdown and JSON: it starts no server and sends nothing anywhere. What its skills ask Claude Code to run, each command shown to you first:

- **`dotnet new install Eolent.Templates@0.2.0-alpha.4`** downloads the Eolent templates from nuget.org and adds them to your `dotnet new` list.
- **`DOTNET_NUGET_SIGNATURE_VERIFICATION=true dnx Eolent.Cli@0.2.0-alpha.4 --yes new <Name> --here`** downloads the Eolent command line from nuget.org and runs it on your machine with your permissions (`dnx` is the .NET 10 SDK's "run a tool without installing it"; `--yes` answers its download question). It creates the application in the current folder.
- **The application's `.mcp.json`** (written by the template, not by this plugin) starts the `eolent` MCP server with `dnx Eolent.Cli@0.2.0-alpha.4 --yes mcp` and `DOTNET_NUGET_SIGNATURE_VERIFICATION=true`. Claude Code asks you to approve it when you continue the conversation in the application's folder.
- **`git clone --branch v0.2.0-alpha.4 https://github.com/eolent/eolent-dotnet`** for the reference identity provider, whose scripts pull and start the ZITADEL and PostgreSQL images from Docker Hub; a `postgres:17-alpine` container for the application's database. Local use only.
- **`npm install`** in the web project, from npmjs.com, if you ask for the web project.
- **`dotnet tool install --global dotnet-ef`**, only if it is missing, for the migrations.
- **`validate-description`** runs `node check-description.mjs <folder>` from its own folder: it reads the description folder, writes nothing, sends nothing, and needs no package.
- **`export-sample`** reads a copy of the old database or the old application's pages that you name, only after your yes (and for production only on your yes for that run), so their values pass through the conversation; it writes the sample to a folder you name outside every git working tree, with personal data masked by default and secret columns left out, and runs `node check-sample.mjs` on it. It sends nothing anywhere. The sample is your data: do not commit or share it.
- **`rebuild-from-description`** reads a copy of the old application's database that you name, read-only, with a connection string from your environment, and only on your yes adds a load project and a database driver package for that database's engine to the application, from nuget.org (for example `Npgsql` for PostgreSQL, `MySqlConnector` for MySQL, `Microsoft.Data.SqlClient` for SQL Server). This plugin does not pin that package: the skill shows you its name and exact version before it adds it, the application's lock file then pins it, and its hash is NuGet's to check, as for any package the application uses.

What limits the trust you give `Eolent.Cli`:

- The version is exact (`0.2.0-alpha.4`), never "latest".
- NuGet checks nuget.org's repository signature of the package when `DOTNET_NUGET_SIGNATURE_VERIFICATION=true` is set, as the `start` skill's creation command and the application's `.mcp.json` do. Without it NuGet skipped the check on macOS; Linux and Windows are not checked yet.
- The release workflow of eolent-dotnet attests every package it builds. The attestation covers the file the release run built, which is an artifact of that run; nuget.org then adds its repository signature (`.signature.p7s`), so the file you download from nuget.org has another digest and `gh attestation verify` finds no attestation for it. To check: download the run's artifact (`gh run download <run> -R eolent/eolent-dotnet`; the run of the tag `v0.2.0-alpha.4`), run `gh attestation verify <the artifact's Eolent.Cli .nupkg> --repo eolent/eolent-dotnet`, and compare its contents with the nuget.org file: they are the same apart from `.signature.p7s` (checked for `0.2.0-alpha.4` on 2026-12-03, release run 47048450015).
- The SHA-512 of the packages, as nuget.org lists them (base64), which this repository's CI compares with the published files:

| Package | SHA-512 |
|---|---|
| `Eolent.Cli` `0.2.0-alpha.4` | `lYIYRGaDbsrDNQ3jC4NeSqQPB67f4196IAMNISf3qgEQooRziB7UEn7FnoXNCpb1In71Ke4sym/U3AV/WsF9mA==` |
| `Eolent.Templates` `0.2.0-alpha.4` | `SPo4lv7vTiKHtX/S4Am1yInv2ccIlRpgaSI4cqZRDj9T+Hai2DI4Jc0GFNj0XDCuBv1TmOMv+4ZVfPkHnHxw0Q==` |

Migrations, secrets and deployment stay yours: the skills show a migration before the host applies it, never put a secret into the conversation, and run nothing on a server you did not name.

## Requirements

The .NET 10 SDK, Docker with Compose v2, `curl`, `jq`, `openssl` and `git`; Node.js 22 or later for the web project, 18 or later for `validate-description` and `export-sample`.

## Licence

Apache-2.0, like the rest of Eolent.
