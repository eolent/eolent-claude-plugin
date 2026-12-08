# start: the Kotlin backend

The commands of the `start` skill for eolent-kotlin. The skill's `SKILL.md` says the order; this file says how. Eolent **0.2.0-alpha.6**: the command line `eolent-cli` `0.2.0-alpha.6` from Maven Central, started by this plugin's launcher.

The source of these steps is the generated application's own `AGENTS.md` (sections "Building it" and "Run it locally") and the eolent-kotlin repository at its tag: https://github.com/eolent/eolent-kotlin/tree/v0.2.0-alpha.6. When a step here and the application's `AGENTS.md` disagree, the `AGENTS.md` wins; tell the user.

**Package signatures.** The Kotlin tooling has no signature errors of NuGet's kind; its checks are hashes, and each one stops with its own message:

- the launcher: `eolent launcher: The downloaded eolent-cli <version> has SHA-256 <found>, not the pinned <pinned>` (exit code 5). The hash is pinned in the launcher's source. Never edit that hash, and never run the jar some other way to get past it;
- the Gradle wrapper: `Verification of Gradle distribution failed!` (the application's `gradle/wrapper/gradle-wrapper.properties` pins the distribution's SHA-256 in `distributionSha256Sum`). Never remove or change that line;
- npm in the web project: `EINTEGRITY` (the lock file's hash of a package). Never delete the lock file to get past it.

Any of these: stop and show the user the error, as `SKILL.md` says.

## Checks

- `java -version`: the command line needs **JDK 25** as the `java` on the `PATH` (the launcher says "Eolent needs JDK 25 or later" on JDK 11 to 24; on JDK 8 to 10 it cannot start at all and Java answers with an error about the main class or the source file). If it is missing or older, give https://adoptium.net (Temurin 25) and stop. Gradle needs nothing else: the application's wrapper downloads it.
- Nothing more for the migrations: they are SQL files that the host's Flyway applies.
- Node.js for the web project: 22.18 or later (the command line checks it again before it writes anything).

## Create

```bash
java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" new <Name> --here
```

`${CLAUDE_PLUGIN_ROOT}` is this plugin's folder; show the user the expanded path. The launcher downloads `eolent-cli-0.2.0-alpha.6.jar` from Maven Central once (into `~/.eolent/cli/0.2.0-alpha.6/`), checks its SHA-256 against the one pinned in the launcher, and runs it. `new` creates the application in the current folder, on PostgreSQL (`--database mysql` for MySQL), with `eolent/Eolent.java` (the same launcher, pinned to the same version and hash) and `.mcp.json`, which starts the server with `java eolent/Eolent.java mcp`.

For the web project, add it after the creation, in the same folder:

```bash
java eolent/Eolent.java web add            # an OIDC sign-in, at the reference identity provider
```

It runs `npx @eolent/web@0.2.0-alpha.6`, which downloads the web tooling from npmjs.com, and writes `web/`.

## The reference identity provider

It lives in the eolent-dotnet repository (the provider is shared by both backends). Propose cloning it at the tag of the same version, outside the application folder (ask where; for example `$HOME/eolent-dotnet-0.2.0-alpha.6`):

```bash
git clone --depth 1 --branch v0.2.0-alpha.6 https://github.com/eolent/eolent-dotnet "$HOME/eolent-dotnet-0.2.0-alpha.6"
```

Its scripts are in `deploy/reference-idp` of that clone. Only one provider can run on a machine (they share port 8080): if `up.sh` names another running provider, ask the user before you stop it with `./up.sh down` in its folder (that keeps its data). After `./up.sh down`, start it again with `./up.sh && ./bootstrap.sh`: `bootstrap.sh` is safe to repeat and starts the claim target, without which no token carries the tenant.

## The database

`docker compose up -d` in the application's root: the application's `compose.yaml` runs its development database (PostgreSQL 18, or MySQL with `--database mysql`), with the name, user and password of the application. Its port is the database's usual one (5432 or 3306): if it is taken, say so and ask the user what runs there; do not stop it yourself.

## First migration

A new application needs none of its own: the platform modules bring their tables and create them when the host starts (each with its own migration history), and each entity the `add-module` skill adds brings its migration, which the host's Flyway applies when it starts in development. So there is nothing to write before the first start. To apply migrations without starting the host, `java eolent/Eolent.java migrations apply` (the `eolent` server's `apply_migrations` tool only when it was started with `--allow-database`, which `.mcp.json` does not do).

## Run the host

As "Run it locally" of the application's `AGENTS.md` shows, in the background, with the provider's settings in the environment:

```bash
( export $("<provider folder>/deploy/reference-idp/host-env.sh"); ./gradlew bootRun --args='--spring.profiles.active=local-idp' )
```

The first run downloads Gradle and the application's dependencies from Maven Central. The host listens on http://localhost:8081. Without `EOLENT_CURSOR_KEY` it warns that list cursors use a random key: expected on one machine. Without the provider, `--spring.profiles.active=dev` runs it with its own development tokens (the host prints one); the steps of `SKILL.md` use the provider.
