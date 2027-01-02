# Eolent plugin for Claude Code

Skills that let you create and extend an [Eolent](https://eolentislabs.com/eolent/) multi-tenant application by talking to Claude Code: start a new application from an empty folder, add a module or an entity, work with tenants, users and permissions, deploy to a test server, and run the checks. Alpha: it pins Eolent `0.2.0-alpha.19`.

## Install

You need Claude Code, `git` (Claude Code clones the marketplace with it), Docker with Compose v2, and `curl`, `jq` and `openssl` (the identity provider's scripts use them). Then, for the backend you choose:

- **.NET** (eolent-dotnet): the .NET 10 SDK, Node.js 22 or later for the web project, and the `dotnet-ef` tool, which the `start` skill offers to install.
- **Kotlin / Spring Boot** (eolent-kotlin): a JDK 25, which does not have to be your default Java (any `java` 11 or later on the `PATH` starts the command line, which finds the JDK 25; the `start` skill says how to install one) and Node.js 22.18 or later for the web project. Gradle comes with the application.

The `start` skill checks them before it creates anything and says what is missing. No GitHub account is needed: the repository is public.

These two commands are for Claude Code **in a terminal**: open a terminal in an empty folder, start `claude`, and type them at its prompt. In the Claude desktop app (seen with Claude Code 2.1.321), `/plugin` opens the app's own plugin screen instead of taking the commands. Staying in the terminal also keeps the later step simple: after the application is created, the `start` skill asks you to continue the conversation in its folder with `claude -c` in the same terminal.

```text
/plugin marketplace add eolent/eolent-claude-plugin
/plugin install eolent@eolent
```

On Claude Code 2.1.275 or later one step also works: `/plugin install eolent --marketplace eolent/eolent-claude-plugin`. Then, in an empty folder, ask for an application ("Create an Eolent application called Tickets with the web project, and get it running").

## Example prompts

Type these in Claude Code after installing the plugin; each names the skill it starts.

1. In an empty folder: "Create an Eolent application called Tickets on .NET with the web project, and get it running." (`start`; say "on Kotlin" for the other backend)
2. In the application's folder: "Add a module Helpdesk with an entity Ticket (title, status open or closed) and an entity Comment (text) that belongs to a ticket, with their screens." (`add-module`)
3. "Add a second tenant, a read-only user in it, and show me the audit log of what they did." (`tenants-and-access`)
4. "Run all the checks and tell me what failed and why." (`checks`)

## Support

- Questions and bugs: [GitHub issues of this repository](https://github.com/eolent/eolent-claude-plugin/issues).
- Security vulnerabilities: report them privately through [GitHub's private vulnerability reporting](https://github.com/eolent/eolent-claude-plugin/security/advisories/new) of this repository, not in a public issue.
- Maintainer: Eolentis labs s.r.o., https://eolentislabs.com/eolent/

## Skills

| Skill | What it does |
|---|---|
| `design-app` | For an application that is only an idea: an interview about your work, one question at a time, that ends in a folder with the requirements and the data design per module ([design format](skills/design-app/design-format.md)), the add-ons that cover a part, what Eolent does not cover, and a small first version. A script checks the folder's shape and completeness, not whether the design is right. Needs no SDK and no Docker. **Untried** with a real user |
| `start` | Checks the .NET 10 SDK, Docker and the other tools; creates the application in the current folder; asks you to continue the conversation there so the application's `eolent` MCP server loads; starts the reference identity provider and the database; adds the first migration; runs the host and signs in |
| `add-module` | Requirements and data design first, then the `eolent` tools (`add_module`, `add_entity`, `add_migration`), tests named after the requirements, checks |
| `tenants-and-access` | A second tenant and its isolation, a read-only user, the audit log |
| `deploy` | The application's own deployment guide, step by step, on a server you name |
| `checks` | Build, tests, the manifest check; what a failure means |
| `add-attachments` | Files on the records of an entity (a signed PDF on a contract): the user's decisions first (who may open and add, folder or bucket, limits), then `add_attachments`, a migration, the web part, tests, and a hand-over that says what the backup covers. **Run end to end on .NET** (a contract register, the signed PDF attached in the browser, a colleague opens it, a person without the permission is refused, restore into empty volumes); **untried on Kotlin**. |
| `add-integration` | An integration with an outside service from its documentation and terms: requirements first, then `add_client` (typed client, timeouts, retries, secret setting) and `add_job` (a scheduled load or check, safe to rerun), tests on recorded answers only, checks. **Evaluated once** on recorded documentation of the exchange-rates and party-checks shapes, both stacks, with a scripted user: [the record](docs/add-integration-evaluation.md) |
| `rebuild-from-description` | Builds an Eolent application that replaces an existing one, from a description in the [description format](skills/rebuild-from-description/description-format.md): checks the description, `start`, `add-module` per module with legacy identifiers, tenants, a repeatable load from a copy of the old database with a counts-and-totals check, `checks`. **Untried**: not run in a real session yet; the load is hand work in this version |
| `database-first` | Screens, sign-in and permissions over the tables of an existing PostgreSQL, SQL Server (.NET) or MySQL (Kotlin) database: what to ask first, a read-only user, `eolent db import`, the report answered question by question with the owner, adoption scripts that only the owner runs, a copy before the live database, going back. Needs a release after `0.2.0-alpha.20`. **Not run in a real session yet** |
| `validate-description` | Checks a description folder against the format (shape and completeness, not truth) with a script; for the describer before the owner's review, and as step 1 of `rebuild-from-description` |
| `export-sample` | Exports a few rows of every table a module takes over, **closed** under the description's references, from a read-only copy of the old database or from the running old application in your browser (Claude in Chrome), with personal data masked by default and secrets left out; a script checks it. For showing data early in a development or demo installation, not the migration. **Untried** on a real application |

Each skill has its steps in `SKILL.md` and the commands of one backend in a stack file next to it. This version has both backends: .NET (eolent-dotnet, `dotnet.md`) and Kotlin / Spring Boot (eolent-kotlin, `kotlin.md`). `design-app`, `validate-description` and `export-sample` do not depend on the backend and have no stack file.

## What it runs, downloads and sends

The plugin itself is Markdown and JSON: it starts no server and sends nothing anywhere. What its skills ask Claude Code to run, each command shown to you first:

- **`dotnet new install Eolent.Templates@0.2.0-alpha.19`** downloads the Eolent templates from nuget.org and adds them to your `dotnet new` list.
- **`DOTNET_NUGET_SIGNATURE_VERIFICATION=true dnx Eolent.Cli@0.2.0-alpha.19 --yes new <Name> --here`** downloads the Eolent command line from nuget.org and runs it on your machine with your permissions (`dnx` is the .NET 10 SDK's "run a tool without installing it"; `--yes` answers its download question). It creates the application in the current folder.
- **The application's `.mcp.json`** (written by the template, not by this plugin) starts the `eolent` MCP server with `dnx Eolent.Cli@0.2.0-alpha.19 --yes mcp` and `DOTNET_NUGET_SIGNATURE_VERIFICATION=true`. Claude Code asks you to approve it when you continue the conversation in the application's folder.
- **`git clone --branch v0.2.0-alpha.19 https://github.com/eolent/eolent-dotnet`** for the reference identity provider, whose scripts pull and start the ZITADEL and PostgreSQL images from Docker Hub; a `postgres:17-alpine` container for the application's database. Local use only.
- **`npm install`** in the web project, from npmjs.com, if you ask for the web project.
- **Kotlin: `java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" new <Name> --here`** runs this plugin's launcher, a single Java source file with no dependencies. On its first run it downloads `eolent-cli-0.2.0-alpha.19.jar` from Maven Central (`repo1.maven.org`) into `~/.eolent/cli/0.2.0-alpha.19/`, checks the SHA-256 pinned in the launcher's own source, and runs it on your machine with your permissions. It creates the application in the current folder. The application's `.mcp.json` (written by the command line, not by this plugin) starts the `eolent` MCP server with `java eolent/Eolent.java mcp`, the same launcher with the same pin.
- **Kotlin: `./gradlew`** in the application downloads Gradle (its SHA-256 is pinned in the application's `gradle-wrapper.properties`) and the application's dependencies from Maven Central; **`java eolent/Eolent.java web add`** runs `npx @eolent/web@0.2.0-alpha.19`, which downloads the web tooling from npmjs.com; **`docker compose up -d`** starts the application's development database from its `compose.yaml`.
- **`dotnet tool install --global dotnet-ef`**, only if it is missing, for the migrations.
- **`design-app`** writes the design folder at the place you agree on, reads the module catalogue and the documents of `github.com/eolent/eolent`, and runs `node check-design.mjs <folder>` from its own folder, which reads the design folder, writes nothing, sends nothing, and needs no package.
- **`validate-description`** runs `node check-description.mjs <folder>` from its own folder: it reads the description folder, writes nothing, sends nothing, and needs no package.
- **`export-sample`** reads a copy of the old database or the old application's pages that you name, only after your yes (and for production only on your yes for that run), so their values pass through the conversation; it writes the sample to a folder you name outside every git working tree, with personal data masked by default and secret columns left out, and runs `node check-sample.mjs` on it. It sends nothing anywhere. The sample is your data: do not commit or share it.
- **`rebuild-from-description`** reads a copy of the old application's database that you name, read-only, with a connection string from your environment, and only on your yes adds a load project and a database driver package for that database's engine to the application, from nuget.org (for example `Npgsql` for PostgreSQL, `MySqlConnector` for MySQL, `Microsoft.Data.SqlClient` for SQL Server). This plugin does not pin that package: the skill shows you its name and exact version before it adds it, the application's lock file then pins it, and its hash is NuGet's to check, as for any package the application uses.

What limits the trust you give `eolent-cli` (Kotlin):

- The version and the SHA-256 of the jar are pinned in `launcher/Eolent.java`; the launcher never fetches a hash, refuses a jar with another one, and has no "latest". This repository's CI compares the pin with the file on Maven Central, and the launcher with eolent-kotlin's own at the tag `v0.2.0-alpha.19`.
- The release workflow of eolent-kotlin signs the artifacts for Maven Central and attests the jar it builds; the SHA-256 is in the summary of the release run.
- The SHA-256 of the jar, as pinned in the launcher (hex):

| Artifact | SHA-256 |
|---|---|
| `eolent-cli` `0.2.0-alpha.19` | `4ad93d02dd28eab8d42abfbd7a74c73d3372a9f802996cb881018b4124b658cf` |

What limits the trust you give `Eolent.Cli`:

- The version is exact (`0.2.0-alpha.19`), never "latest".
- NuGet checks nuget.org's repository signature of the package when `DOTNET_NUGET_SIGNATURE_VERIFICATION=true` is set, as the `start` skill's creation command and the application's `.mcp.json` do. Without it NuGet skipped the check on macOS; Linux and Windows are not checked yet.
- The release workflow of eolent-dotnet attests every package it builds. The attestation covers the file the release run built, which is an artifact of that run; nuget.org then adds its repository signature (`.signature.p7s`), so the file you download from nuget.org has another digest and `gh attestation verify` finds no attestation for it. To check: download the run's artifact (`gh run download <run> -R eolent/eolent-dotnet`; the run of the tag `v0.2.0-alpha.19`), run `gh attestation verify <the artifact's Eolent.Cli .nupkg> --repo eolent/eolent-dotnet`, and compare its contents with the nuget.org file: they are the same apart from `.signature.p7s` (checked for `0.2.0-alpha.7` on 2026-12-08, release run 48064732572; not repeated yet for `0.2.0-alpha.19`).
- The SHA-512 of the packages, as nuget.org lists them (base64), which this repository's CI compares with the published files:

| Package | SHA-512 |
|---|---|
| `Eolent.Cli` `0.2.0-alpha.19` | `Se0TVhbvbYWxRhAF+51aZAsukgJVHgt/P0fqocU6Xsh1c8W1E07tsVHwb2EFMOiF76WLtQ9OqpmJqBVQeGC4ug==` |
| `Eolent.Templates` `0.2.0-alpha.19` | `JXftYdgixdi+rS63WJAK7aPD70mTK3kzKOS22dFscIFnG7PAjId9RxU45H+qRKvNIshnIUFVq5V67SxJhJCLmg==` |

Migrations, secrets and deployment stay yours: the skills show a migration before the host applies it, never put a secret into the conversation, and run nothing on a server you did not name.

## Requirements

Docker with Compose v2, `curl`, `jq`, `openssl` and `git`; for .NET applications the .NET 10 SDK, for Kotlin applications an installed JDK 25 (not necessarily your default Java) and `java` 11 or later on the `PATH`; Node.js 22 or later for the web project (22.18 or later with Kotlin), 18 or later for `design-app`, `validate-description` and `export-sample`.

## Licence

Apache-2.0, like the rest of Eolent.
