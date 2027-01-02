# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository.

## What this repository is

The Claude Code plugin marketplace of Eolent and its one plugin, `eolent`. The plugin is thin: skills that say the order of steps and which tool or document to use. The rules live elsewhere, and the skills point to them:

- each generated application's `AGENTS.md` (from the `eolent-saas` template of [eolent/eolent-dotnet](https://github.com/eolent/eolent-dotnet), or from `eolent new` of [eolent/eolent-kotlin](https://github.com/eolent/eolent-kotlin)), and each Kotlin module's own `AGENTS.md`;
- the hub [eolent/eolent](https://github.com/eolent/eolent) (specification, module author guide, using with coding agents);
- the getting-started page and the tutorial of eolent-dotnet, at the tag of the pinned version;
- the `eolent` MCP server's `search_docs` and `read_doc`.

A skill never copies a rule from those: every copy is a second source that drifts. When a skill and its source disagree, fix the skill.

## Layout

- `.claude-plugin/marketplace.json`: the marketplace (name `eolent`), one entry.
- `plugins/eolent/.claude-plugin/plugin.json`: the plugin manifest.
- `plugins/eolent/skills/<name>/SKILL.md`: `design-app`, `start`, `add-module`, `add-attachments`, `add-integration`, `tenants-and-access`, `deploy`, `checks`, `import-spreadsheet`, `rebuild-from-description`, `validate-description`, `export-sample`. Frontmatter: `name` (the folder name) and `description` (when Claude should use it). `SKILL.md` holds the steps every backend goes through and no backend's commands.
- `plugins/eolent/skills/<name>/dotnet.md` and `kotlin.md`: the **stack file**, the commands of one backend for that skill. `SKILL.md` tells the backend from the application's root (the `stack` of `eolent.json`, or `<Name>.slnx` for a .NET application made before `0.2.0-alpha.5`) and links the stack file; a fix for one backend goes into its stack file only. `design-app`, `validate-description` and `export-sample` run no backend's commands and have no stack file (`scripts/check.mjs` names them).
- `plugins/eolent/skills/validate-description/check-description.mjs` and `description.mjs`: the description format's checks (the second is shared with `export-sample/check-sample.mjs`, the sample format's checks), run by those skills; `tests/samples/` holds a valid and an invalid sample of `tests/descriptions/valid` and the invalid one's expected problems; `tests/descriptions/` holds a valid and an invalid description and the invalid one's expected problems for each format version (`-2` is format 2), which `scripts/check.mjs` runs it against. A change to a **(checked)** part of the format changes the script, the fixtures and the expected problems in the same PR.
- `plugins/eolent/skills/rebuild-from-description/description-format.md`: the **description format**, the contract between a describer of an existing application and the `rebuild-from-description` skill. It is the format's one source. `plugins/eolent/skills/export-sample/sample-format.md`: the **sample format**, likewise. These are the reference files skills have (`scripts/check.mjs` names them).
- `plugins/eolent/skills/design-app/design-format.md`: the **design format**, what a new application is built from; its one source. `check-design.mjs` next to it checks the parts marked **(checked)**; the parts it shares with the description format (sections, tables, requirement ids, build order, questions) are in `validate-description/markdown.mjs`. `tests/designs/` holds a valid and an invalid design and the invalid one's expected output, under the same rule as the descriptions'.
- `plugins/eolent/launcher/Eolent.java`: eolent-kotlin's launcher (`cli/launcher/Eolent.java`) with the pinned version and the SHA-256 of `eolent-cli` filled in; the Kotlin `start` runs it with `java`. Nothing else in it differs from eolent-kotlin's at the tag (the check compares them).
- `plugins/eolent/README.md`: what the plugin runs, downloads and sends, the SHA-512 of the pinned NuGet packages and the SHA-256 of the pinned `eolent-cli` jar. Anthropic's plugin directory requires this section; keep it true.
- `scripts/check.mjs`: the checks CI runs (`node scripts/check.mjs`; `--offline` skips the network checks).

## The pinned version

The plugin's `version` is the Eolent version its skills pin, the same on both backends. One number appears in `plugin.json`, in every `Eolent.Cli@` and `Eolent.Templates@` and `@eolent/web@` of the skills, their stack files and the plugin README, in the eolent-dotnet and eolent-kotlin tags the skills link (`v<version>`), in the launcher's `VERSION`, and in the hash tables. `scripts/check.mjs` fails when they differ, when the version is not on nuget.org or Maven Central, when a hash differs from the published file, or when the launcher differs from eolent-kotlin's at the tag apart from its pin.

To move to a new Eolent release: change the number everywhere, put the new hashes into the README (base64 SHA-512 of each `.nupkg` from nuget.org; the check prints the right value when it differs) and the jar's SHA-256 into the launcher and the README (the eolent-kotlin release run's summary has it; the check compares it with Maven Central's file), check that the release run attested the packages (`gh attestation verify` on the run's artifact, not on the nuget.org file, which nuget.org re-signs; compare the two apart from `.signature.p7s`), read the release's upgrade notes for anything the skills say, and rerun a `start` in an empty folder.

Stack files hold notes that belong to one Eolent version and are not version strings, so the pin check does not catch them: on a pin move, reread each `dotnet.md` and `kotlin.md` for them (today: the lock-file line in `checks/dotnet.md`, against the application's `AGENTS.md`; in `rebuild-from-description/dotnet.md` and `kotlin.md`, the hand-added legacy identifier and the hand-written load, there until the generators and templates have them; in `start/kotlin.md` and `start/SKILL.md`, the note that a `single` Kotlin application cannot become `multi` until step K-S5 is released; in `tenants-and-access/kotlin.md` and `add-module/kotlin.md`, the .NET tutorial standing in for a Kotlin one).

## The two backends

Each skill with backend commands has a `dotnet.md` and a `kotlin.md` with the same `##` sections its `SKILL.md` names (the check enforces both). A change to the steps every backend goes through goes into `SKILL.md`; a change to one backend's commands into its stack file only. Each stack file names its backend's integrity errors under "Package signatures" (NuGet's `NU30xx`; for Kotlin the launcher's hash, the Gradle wrapper's `distributionSha256Sum` and npm's `EINTEGRITY`), so the shared rule has something to rely on for both. A change to a stack file is run in a real session on its backend before it merges, and the PR says which steps were run.

## Rules

1. Skills are step lists. Point to the source of a rule; do not restate it.
2. A skill shows a command before it runs it, never installs system software, never writes `.mcp.json`, never applies a migration outside what the application's guide allows, and never puts a secret or password into the conversation.
3. Nothing in a skill claims what was not checked. A step that was not run in a real session says so in the PR.
4. Sign off every commit (`git commit -s`); the DCO check rejects unsigned commits (hub ADR 0002).
5. Never commit secrets, credentials, tokens or personal data. Use neutral, factual wording; public project material only.
6. Wording about Anthropic follows the hub's brand rule (`docs/brand/README.md`): "available in Claude Code's plugin directory" once it is, never "partner" or "endorsed".
7. Before you build a new feature, check the hub's [list of planned commercial add-ons](https://github.com/eolent/eolent/blob/main/docs/free-and-commercial.md#planned-commercial-add-ons). A feature on it is not added to the open-source repositories: stop, and tell the person who gave you the task which feature it is (hub [ADR 0028](https://github.com/eolent/eolent/blob/main/docs/adr/0028-commercial-features-and-contributions.md)). If you cannot read the list, ask that person before you build the feature.

## Checks before proposing a change

```bash
node scripts/check.mjs
claude plugin validate --strict .                   # the marketplace
claude plugin validate --strict plugins/eolent      # the plugin
```

CI runs `scripts/check.mjs`. Claude Code does not run in CI: run the validator locally and say in the pull request description that `claude plugin validate --strict` passed, with the Claude Code version (for example "Claude Code 2.1.321"). The CI job `validator record` fails a pull request whose description lacks either; it checks the record, not the run.
