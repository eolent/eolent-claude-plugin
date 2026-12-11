# checks: the Kotlin backend

The commands of the `checks` skill for eolent-kotlin `0.2.0-alpha.8`, as the application's `AGENTS.md` section "Checks" writes them; when they differ, that section wins.

1. The build and 2. the tests: `JAVA_HOME="$(java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" java-home)" && export JAVA_HOME && ./gradlew build` in the application's root. `java-home` prints the JDK 25 to build on, which need not be the default Java; the plugin's launcher has it for every application, also one made before `0.2.0-alpha.8`, whose own launcher does not. It compiles with warnings as errors and runs the tests on a real database (Docker must run).
3. The manifest check: the host checks every module's `module.json` against the code when it starts, and refuses to start when they disagree; the generated API tests start it, so `./gradlew build` covers it. There is no separate command.
4. The web project, if there is one: `npm run typecheck` and `npm test` in `web/`, after `java eolent/Eolent.java web sync` when the API changed.

**Package signatures.** The Kotlin tooling's hash errors are named in the `start` skill's [kotlin.md](../start/kotlin.md) ("Package signatures"). Stop on any of them; never edit a pinned hash or remove `distributionSha256Sum`.

**Lock files.** The Gradle build has no lock files; the versions are in `gradle/libs.versions.toml`. The web project's `package-lock.json` is committed.

**The conformance suite.** The hub's suite (https://github.com/eolent/eolent/tree/main/conformance, at the commit of the application's Eolent release; `node --test conformance/tests/*.test.mjs` with `EOLENT_BASE_URL` at a running host) needs fixtures: tenants, principals with tokens, and one entity of the application. eolent-kotlin's CI script shows how it sets them up: https://github.com/eolent/eolent-kotlin/blob/v0.2.0-alpha.8/tools/cli/check-conformance.sh. That script is written for a throwaway application: it adds a module `Widgets` to the application it is given, so never run it on the user's application as it is. Adapt it to one of the application's own entities, on a host and database of its own, and show the user the adapted script before it runs.
