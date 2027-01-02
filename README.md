# eolent-claude-plugin

The Claude Code plugin marketplace of [Eolent](https://eolentislabs.com/eolent/), with one plugin, `eolent`: skills for creating and extending an Eolent multi-tenant application from Claude Code. Alpha.

You need Claude Code, `git` (Claude Code clones the marketplace with it), Docker with Compose v2, and `curl`, `jq` and `openssl` (the identity provider's scripts use them). Then, for the backend you choose:

- **.NET** (eolent-dotnet): the .NET 10 SDK, Node.js 22 or later for the web project, and the `dotnet-ef` tool, which the `start` skill offers to install.
- **Kotlin / Spring Boot** (eolent-kotlin): a JDK 25, which does not have to be your default Java (any `java` 11 or later on the `PATH` starts the command line, which finds the JDK 25; the `start` skill says how to install one) and Node.js 22.18 or later for the web project. Gradle comes with the application.

The `start` skill checks them before it creates anything and says what is missing. No GitHub account is needed: the repository is public.

These two commands are for Claude Code **in a terminal**: open a terminal in an empty folder, start `claude`, and type them at its prompt. In the Claude desktop app (seen with Claude Code 2.1.321), `/plugin` opens the app's own plugin screen instead of taking the commands. Staying in the terminal also keeps the later step simple: after the application is created, the `start` skill asks you to continue the conversation in its folder with `claude -c` in the same terminal.

```text
/plugin marketplace add eolent/eolent-claude-plugin
/plugin install eolent@eolent
```

Then, in an empty folder: "Create an Eolent application called Tickets on Kotlin with the web project, and get it running." (or on .NET; without a backend, Claude asks which). What the plugin runs and downloads is in [plugins/eolent/README.md](plugins/eolent/README.md).

Eolent itself is in [eolent/eolent](https://github.com/eolent/eolent) (the specification and documentation), [eolent/eolent-dotnet](https://github.com/eolent/eolent-dotnet), [eolent/eolent-kotlin](https://github.com/eolent/eolent-kotlin) and [eolent/eolent-react](https://github.com/eolent/eolent-react). Every surface the plugin uses (the `eolent` command line, its MCP server, each application's `AGENTS.md`) works without Claude Code too; see the hub's [using Eolent with coding agents](https://github.com/eolent/eolent/blob/main/docs/using-with-coding-agents.md).

How you update the installed plugin: Refresh it with 
```text
/plugin marketplace update eolent
```, then update the plugin with
```text
/plugin update eolent@eolent
```. If that isn’t offered, uninstall and install it again with `/plugin install eolent@eolent`, then restart.

## Layout

```text
.claude-plugin/marketplace.json     the marketplace: one entry, the plugin below
plugins/eolent/
  .claude-plugin/plugin.json        name, version (= the Eolent version the skills pin), links
  skills/<name>/SKILL.md            design-app, start, add-module, add-integration, tenants-and-access, deploy, checks, rebuild-from-description, validate-description, export-sample: the steps
  skills/<name>/dotnet.md           the .NET commands of that skill
  skills/<name>/kotlin.md           the Kotlin / Spring Boot commands of that skill
  launcher/Eolent.java              the Kotlin command line's launcher, pinned to the plugin version
  README.md                         what the plugin runs, downloads and sends; package hashes
  icon.png
tests/descriptions/                 the description validator's fixtures
tests/samples/                      the sample check's fixtures
tests/designs/                      the design check's fixtures
scripts/check.mjs                   the checks CI runs
```

Contributing: see [AGENTS.md](AGENTS.md). Licence: Apache-2.0.
