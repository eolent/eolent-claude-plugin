---
name: checks
description: Run the checks of an Eolent application (build with warnings as errors, tests including the architecture rules, the manifest check, the conformance suite) and explain what a failure means. Use after any change to an Eolent application, or when the user asks whether it is correct, green or ready.
---

# Run the checks

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root:

- `<Name>.slnx` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `settings.gradle.kts` (Kotlin / Spring Boot, eolent-kotlin): no stack file in this plugin version. Say so, keep every step and rule of this file, and take the commands from the application's own `AGENTS.md` where it says "the stack file".

## The checks

The application's `AGENTS.md`, section "Checks", lists the commands this application runs before a change is proposed. Run them in that order and report each result. The stack file says what each one is for this backend:

1. The build: warnings are errors.
2. The tests: the application's tests, including the architecture tests that fail a change breaking the layer rules.
3. The manifest check: the operations in each module's `module.json` are generated from its endpoints and must match them. It needs no database.
4. Anything else that section lists (for the web project: its type check and tests).

When the host is running, the hub's conformance suite can run against it too; the stack file links the commands.

When something fails:

- **A package signature error** (the stack file names them; without a stack file, any error the tool calls a signature or trust error) is not a failure to fix in the code: stop and show it to the user. Never turn the signature check off.
- **Fix the cause, not the test.** Never weaken, skip or delete a test, an architecture rule or an analyzer to get green. If a rule seems wrong, say so to the user and stop.
- What a failure means comes from the application's `AGENTS.md` (sections "Rules" and "Packages, lock files and the licence list") and from the `eolent` tools `search_docs` and `read_doc`; quote the rule you rely on.
- A restore that fails on a lock file means a new project needs its lock file committed (the application's `AGENTS.md` says how); do not turn the lock files off.

Report: which checks ran, which passed, and for each failure the cause and the fix you propose.
