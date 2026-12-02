---
name: checks
description: Run the checks of an Eolent application (build with warnings as errors, tests including the architecture rules, the manifest check, the conformance suite) and explain what a failure means. Use after any change to an Eolent application, or when the user asks whether it is correct, green or ready.
---

# Run the checks

The application's `AGENTS.md`, section "Checks", lists the commands this application runs before a change is proposed. Run them in that order and report each result:

1. `dotnet build` in the application's root: warnings are errors.
2. `dotnet test`: the application's tests, including the architecture tests that fail a change breaking the layer rules.
3. The manifest check (`dotnet run --project src/<Name>.Host -- --manifests=check` in Development, exactly as that section writes it): the operations in each module's `module.json` are generated from its endpoints and must match them. It needs no database.
4. Anything else that section lists (for the web project: its type check and tests).

When the host is running, the hub's conformance suite can run against it too; the tutorial's part 8 has the commands: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/tutorial-ticket-tracker.md

When something fails:

- **A NuGet signature error** (`NU30xx`) is not a failure to fix in the code: stop and show it to the user. Never turn the signature check off.

- **Fix the cause, not the test.** Never weaken, skip or delete a test, an architecture rule or an analyzer to get green. If a rule seems wrong, say so to the user and stop.
- What a failure means comes from the application's `AGENTS.md` (sections "Rules" and "Packages, lock files and the licence list") and from the `eolent` tools `search_docs` and `read_doc`; quote the rule you rely on.
- A restore that fails on a lock file means a new project needs its `packages.lock.json` committed (the application's `AGENTS.md` says how); do not turn the lock files off.

Report: which checks ran, which passed, and for each failure the cause and the fix you propose.
