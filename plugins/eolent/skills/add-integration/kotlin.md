# add-integration: the Kotlin backend

The commands of the `add-integration` skill for eolent-kotlin `0.2.0-alpha.12`. The skill's `SKILL.md` says the order; this file says how. The same commands are in the application's `AGENTS.md` and, after the module exists, in the module's own `AGENTS.md` (`get_module_guide`).

**Package signatures.** The Kotlin tooling's hash errors are named in the `start` skill's [kotlin.md](../start/kotlin.md) ("Package signatures"): the launcher's `has SHA-256 ..., not the pinned ...`, the Gradle wrapper's `Verification of Gradle distribution failed!` and npm's `EINTEGRITY`. Stop on any of them; never edit a pinned hash.

## Integration guide

`docs/integrations.md` of eolent-kotlin at the application's version (`search_docs` finds it): the typed client (`eolent-kernel-http`, Resilience4j), timeouts, retries and the circuit breaker, the base-address and secret settings, the test helper for recorded answers. Background jobs: `java eolent/Eolent.java job add` (`add_job`) and the hub's `spec/jobs.md`.

## Incoming webhooks

The incoming-webhook helper of the kernel (the guide's section on incoming webhooks): put it on the module's endpoint with the name of the secret setting that holds the sender's signing secret; the handler stores what arrived and answers, and a job does the work.

## Recorded answers

`add_client` writes the module's first recorded answer and its test; put further recordings next to it (`src/test/resources/recorded/<service>/`) and serve them with the same test helper.
