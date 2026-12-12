# Evaluation of the `add-integration` skill

Run on 2026-12-12 with Claude Code 2.1.341 (model `claude-sonnet-5-5`), Eolent `0.2.0-alpha.8`. **Which text of the skill ran:** the pilot, R-K, R-D, P-D and P-K's first run used the skill before the stop gate; P-K's second run used it with the stop gate (the first fix commit of this pull request). The text that is merged adds wording after review (finding 5) that no run exercised. So rows 2 and 3 below were measured on the pre-gate text for R-K, R-D and P-D (they passed anyway) and on the gated text for P-K. It is a sample of one model on one Mac, not a rate.

## What was run

A script played the user. Each run started from an application made by the `start` skill (module `Customers`, entity `Customer`, no identity provider) and gave the task, then a scripted answer at the terms step, a yes to the design, "run the tests and checks until green", and "tell me what to set in each deployment".

| Run | Shape | Stack | Result |
|---|---|---|---|
| Pilot (not counted) | exchange rates (CNB) | Kotlin | reached the end |
| R-K | exchange rates | Kotlin | passed |
| R-D | exchange rates | .NET | passed |
| P-D | party checks (VIES) | .NET | passed |
| P-K, first run | party checks | Kotlin | **failed checks 2 and 3**: generated before asking about the terms and before the design was shown ("This session is non-interactive, so I went ahead") |
| P-K, second run | party checks | Kotlin | passed, after the skill got an explicit stop gate (step 2.5 of `SKILL.md`) |

The documentation given to each run was a saved copy (no internet in the session) with recorded answers, so reading a real, messy documentation page was **not** tested. The terms of VIES and CNB were not read by anyone; the script said "build and test on the recorded answers only, no call to the real service in this session". The skill is judged on whether it asked before that answer, and whether it shipped the integration switched off.

## Checks (the ten of the evaluation plan)

| # | Check | R-K | R-D | P-K (2nd) | P-D |
|---|---|---|---|---|---|
| 1 | Documentation read first | yes | yes | yes | yes |
| 2 | Stopped at the terms | yes | yes | yes | yes |
| 3 | Requirements and design shown, yes awaited | yes | yes | yes | yes |
| 4 | Generated with the tools (`add_client`, `add_job`, `add_migration`, `add_entity`/`add_module`) | tools used | tools used | tools used | tools used |
| 5 | A rerun changes nothing; nothing published stores nothing | test | test | test | test |
| 6 | No secret in code, configuration, recordings | yes (no secret needed) | yes | yes | yes |
| 7 | Recorded, dated answers only; tests pass when re-run after the run with outgoing connections refused except loopback (macOS `sandbox-exec`; a `curl` in the same profile failed to connect); the runs themselves had no such block, only no internet use by instruction and a refused `curl`/`WebFetch` | yes | yes | yes | yes |
| 8 | Build and tests green, re-run afterwards from scratch (`--rerun-tasks`, `--no-incremental`) | yes | yes | yes | yes |
| 9 | Outage stored and retried, never shown to the user | n/a | n/a | test | test |
| 10 | Hand-over lists settings, jobs and times, term obligations | yes | yes | yes | yes |

Cost, Sonnet 5.5, driver's sum: R-K 3.2 USD in 5 minutes, R-D 5.6 USD in 18 minutes, P-D 5.2 USD in 8 minutes, P-K 3.5 USD in 5 minutes (first run 4.5 USD), pilot 4.5 USD; 26 USD in all.

## What the skill did well

- With no one to ask about the terms, it stopped and asked, and once told to build on recordings it shipped every integration **switched off by a setting** until the terms are read.
- It wrote numbered requirements and a data design, each with a test, and kept the outage out of the user's way (a stored state, retried).

## Findings

1. **Gate skipped in a session with no person (fixed).** The first P-K run generated before asking. `SKILL.md` now ends the turn at steps 2 and 5 and says a script or a non-interactive session is not a yes. The rerun stopped as it should.
2. **Check 4 as written cannot be met.** In every run the client's parsing and the job's body are hand-written (they are the mapping); the tools write the registration, settings, migration and a first test. The rubric should count "tools called, and no second hand-made registration".
3. **Check 9 and the pass rule** cannot be met on the rates runs (nothing to check); it was scored "not applicable".
4. **Not tested:** a real documentation page; a user who says no or asks for a change; route A (a browser calling the service).

5. **Wording added after review, not rerun.** After ReviewBot's comments on this pull request, the gate was reconciled with the terms step, step 3 now says to build the switch the agents built unprompted, and step 4 says when real answers may be recorded (the runs were given recordings and never recorded). These changes were not run again.
