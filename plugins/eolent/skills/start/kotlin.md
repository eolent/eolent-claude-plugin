# start: the Kotlin backend

The commands of the `start` skill for eolent-kotlin. The skill's `SKILL.md` says the order; this file says how. Eolent **0.2.0-alpha.17**: the command line `eolent-cli` `0.2.0-alpha.17` from Maven Central, started by this plugin's launcher.

The source of these steps is the generated application's own `AGENTS.md` (sections "Building it" and "Run it locally") and the eolent-kotlin repository at its tag: https://github.com/eolent/eolent-kotlin/tree/v0.2.0-alpha.17. When a step here and the application's `AGENTS.md` disagree, the `AGENTS.md` wins; tell the user.

**Package signatures.** The Kotlin tooling has no signature errors of NuGet's kind; its checks are hashes, and each one stops with its own message:

- the launcher: `eolent launcher: The downloaded eolent-cli <version> has SHA-256 <found>, not the pinned <pinned>` (exit code 5). The hash is pinned in the launcher's source. Never edit that hash, and never run the jar some other way to get past it;
- the Gradle wrapper: `Verification of Gradle distribution failed!` (the application's `gradle/wrapper/gradle-wrapper.properties` pins the distribution's SHA-256 in `distributionSha256Sum`). Never remove or change that line;
- npm in the web project: `EINTEGRITY` (the lock file's hash of a package). Never delete the lock file to get past it.

Any of these: stop and show the user the error, as `SKILL.md` says.

## Checks

- **The JDK**: two commands.
  1. `java -version`: any JDK **11 or later** as the `java` on the `PATH` of the terminal Claude Code was started from starts the launcher, and the `eolent` MCP server that the application's `.mcp.json` starts later.
  2. `java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" java-home`: prints the **JDK 25** the command line and Gradle will run on. It does not have to be the default Java: the launcher looks for an installed one (`EOLENT_JAVA_HOME` when set, `JAVA_HOME`, the usual places of macOS, Homebrew, SDKMAN, asdf, IntelliJ, Gradle, Linux and Windows).

  **When the second exits with code 3** there is no JDK 25 on this machine (or `EOLENT_JAVA_HOME` names something else: show its message). Give the one command for this machine, which the user runs (never install it yourself, as `SKILL.md` says), then run `java-home` again:
  - macOS with Homebrew (`brew` on the `PATH`): `brew install openjdk@25`. It installs next to their other JDKs and does **not** change their default Java. Tell them **not** to run the `sudo ln -sfn …` that Homebrew's note suggests afterwards: that link makes 25 the default for the whole Mac. Do not suggest `brew install --cask temurin@25`: it makes 25 the default Java of every program that does not set `JAVA_HOME`;
  - SDKMAN, only when it already manages their Java (`~/.sdkman/candidates/java/current` exists): `sdk install java <the 25.x-tem identifier from sdk list java>`, answering **no** to "set as default". When SDKMAN has no Java yet, do not suggest it: its first Java becomes the default without a question;
  - Windows with winget: `winget install --id EclipseAdoptium.Temurin.25.JDK --override "/qn ADDLOCAL=FeatureMain"`. The override installs the JDK only. A plain `winget install` of that package puts JDK 25 **first** on the system `PATH` and sets the system `JAVA_HOME` to it, which makes 25 the default Java of the whole machine;
  - otherwise: https://adoptium.net (Temurin 25), and to keep their own default.

  **When `java` is missing or older than 11** (`java -version` fails or says 1.8), the launcher cannot start. Find an installed JDK 25 without Java: on macOS `/usr/libexec/java_home -v 25+` or `$(brew --prefix)/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home`, `~/.sdkman/candidates/java/25*`, on Linux `/usr/lib/jvm/*25*`, on Windows `C:\Program Files\Eclipse Adoptium\jdk-25*`; read `JAVA_VERSION="25…"` in the folder's `release` file, as `java_home` prints the default JDK when there is no 25. If there is none, give the install command above. Then they quit Claude Code and start it again from a terminal where that JDK comes first, without changing their default Java: on macOS or Linux `export JAVA_HOME=<the JDK 25 folder>; export PATH="$JAVA_HOME/bin:$PATH"; claude -c`, in PowerShell `$env:JAVA_HOME='<the JDK 25 folder>'; $env:PATH="$env:JAVA_HOME\bin;$env:PATH"; claude -c`. Show the line with the folder filled in; later sessions need the same.

  **Gradle** needs the same JDK: run every `./gradlew` command in the application's root as `JAVA_HOME="$(java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" java-home)" && export JAVA_HOME && ./gradlew ...`, so that it never runs on another Java. The application's wrapper downloads Gradle itself.
- Nothing more for the migrations: they are SQL files that the host's Flyway applies.
- Node.js for the web project: 22.18 or later (the command line checks it again before it writes anything).

## Create

```bash
java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" new <Name> --here --tenancy multi     # several organisations; --tenancy single for one
```

`${CLAUDE_PLUGIN_ROOT}` is this plugin's folder; show the user the expanded path. The launcher downloads `eolent-cli-0.2.0-alpha.17.jar` from Maven Central once (into `~/.eolent/cli/0.2.0-alpha.17/`), checks its SHA-256 against the one pinned in the launcher, and runs it. `--tenancy` is the answer to the skill's question "one organisation or several" (the command line's default is `single`); use the value the user chose, not the one shown. A `single` Kotlin application cannot become `multi` until step K-S5 of Eolent's plan is released (the application's `AGENTS.md` says so), so until then a different answer means a new application, as `SKILL.md` section 2 says. `new` creates the application in the current folder, on PostgreSQL (`--database mysql` for MySQL), with `eolent/Eolent.java` (the same launcher, pinned to the same version and hash) and `.mcp.json`, which starts the server with `java eolent/Eolent.java mcp`.

For the web project, add it after the creation, in the same folder:

```bash
java eolent/Eolent.java web add            # an OIDC sign-in, at the reference identity provider
```

It runs `npx @eolent/web@0.2.0-alpha.17`, which downloads the web tooling from npmjs.com, and writes `web/`.

## The reference identity provider

It lives in the eolent-dotnet repository (the provider is shared by both backends). Propose cloning it at the tag of the same version, outside the application folder (ask where; for example `$HOME/eolent-dotnet-0.2.0-alpha.17`):

```bash
git clone --depth 1 --branch v0.2.0-alpha.17 https://github.com/eolent/eolent-dotnet "$HOME/eolent-dotnet-0.2.0-alpha.17"
```

Its scripts are in `deploy/reference-idp` of that clone. Only one provider can run on a machine (they share port 8080): if `up.sh` names another running provider, ask the user before you stop it with `./up.sh down` in its folder (that keeps its data). After `./up.sh down`, start it again with `./up.sh && ./bootstrap.sh`: `bootstrap.sh` is safe to repeat and starts the claim target, without which no token carries the tenant.

## The database

`docker compose up -d` in the application's root: the application's `compose.yaml` runs its development database (PostgreSQL 18, or MySQL with `--database mysql`), with the name, user and password of the application. Its port is the database's usual one (5432 or 3306): if it is taken, say so and ask the user what runs there; do not stop it yourself. If the user wants to keep what runs there, publish the application's database on another port: change `ports` in the application's `compose.yaml` (for example `"5433:5432"`), and add `DB_URL=jdbc:postgresql://localhost:5433/<database>` (the name is in `spring.datasource.url` of `application.properties`) and `DB_PASSWORD=<POSTGRES_PASSWORD of compose.yaml>` to the environment of "Run the host", before `./gradlew bootRun`. The host applies the migrations when it starts, so use that rather than `migrations apply`, which this note does not cover.

## First migration

A new application needs none of its own: the platform modules bring their tables and create them when the host starts (each with its own migration history), and each entity the `add-module` skill adds brings its migration, which the host's Flyway applies when it starts in development. So there is nothing to write before the first start. To apply migrations without starting the host, `java eolent/Eolent.java migrations apply` (the `eolent` server's `apply_migrations` tool only when it was started with `--allow-database`, which `.mcp.json` does not do).

## Run the host

As "Run it locally" of the application's `AGENTS.md` shows, in the background, with the provider's settings in the environment:

```bash
( export $("<provider folder>/deploy/reference-idp/host-env.sh"); JAVA_HOME="$(java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" java-home)" && export JAVA_HOME && ./gradlew bootRun --args='--spring.profiles.active=local-idp' )
```

The first run downloads Gradle and the application's dependencies from Maven Central. The host listens on http://localhost:8081. Without `EOLENT_CURSOR_KEY` it warns that list cursors use a random key: expected on one machine. Without the provider, `--spring.profiles.active=dev` runs it with its own development tokens (the host prints one); the steps of `SKILL.md` use the provider.
