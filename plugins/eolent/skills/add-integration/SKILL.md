---
name: add-integration
description: Add an integration with an outside service to an Eolent application the Eolent way (a job that loads data on a schedule, a check against an outside register, a webhook sent or received), from the service's documentation, with a typed client, secret settings and tests against recorded responses. Use when the user asks to call an outside service, load data from one regularly, check records against one, or send or receive webhooks.
---

# Add an integration with an outside service

## The stack

Read the stack file of the application's backend before the steps below, and use its commands wherever this file says "the stack file". Tell the backend from the application's root: the `stack` of its `eolent.json`, or, without that file (a .NET application made before `0.2.0-alpha.5`), `<Name>.slnx` for .NET:

- `dotnet` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `kotlin` (Kotlin / Spring Boot, eolent-kotlin): [kotlin.md](kotlin.md).

## 1. Check the tools

Call the `eolent` tool `list_modules`. It must answer for this folder, and the tool list must have `add_job` and `add_client`; if not, the application is on an Eolent version before them, and the `start` skill says how to move it. Read the application's `AGENTS.md` and the stack file's section "Integration guide", which links the backend's integration guide: it is the authority for clients, timeouts, retries and secrets, this skill only says the order.

**Package signatures.** If a restore, build or tool reports a package signature error (the stack file names them), stop and show the user the error. Never turn the signature check off to get past it.

## 2. Before code: the service and its terms

1. Ask the user for the service's documentation (a link or a file) and read it: the address, the request, the answer's format with an example, when the data is published, the limits, and how a failure looks (an outage, a rate limit, a day with nothing published).
2. Read the service's terms of use. If they cannot be read, or they limit automated use, stop and tell the user: whether the application may call the service is the user's decision, not yours.
3. Write down with the user, as numbered requirements next to the module's (`docs/prd/<module>.md`), what the integration must do and what it must never do. The outside service never blocks a person's work: an outage is a state that is stored and retried, not an error the user sees (the hub's `spec/jobs.md` and the integration guide say how).
4. Write the data design: what is stored (an entity with `add_entity`, every table included), the natural key that makes a rerun change nothing, and which settings exist (an address, a switch, the sources a tenant uses). A credential is a secret setting, never a value in code or a configuration file.
5. Show both to the user and get a yes before you generate anything.

**Stop here.** Items 2 and 5 of this step end your turn: say what you could not read or what the terms limit (first, as item 2 says), show the requirements and the design, ask, and write nothing else in that answer. A session with no person to answer, a script, or your own judgment that the design is obviously right is not a yes. Do not call `add_client`, `add_job`, `add_entity`, `add_module` or `add_migration`, and do not write code, before the user's answer has come. The user's decision on the terms is theirs (item 2): if they allow work on recorded answers only, the integration ships **switched off by a setting** until someone has read the terms, and step 3 builds that switch.

Use `search_docs` and `read_doc` of the `eolent` server for the rules (jobs, secret settings, webhooks in and out) instead of guessing an API.

## 3. Generate

- If the terms were unread or limit automated use (step 2), every job and client you generate starts disabled by a global boolean setting (default off) that the job checks before any call; add a test that nothing is called while it is off, and name the setting in the hand-over.
- The client: `add_client` with the module, the service's name, its base address and the way the service authenticates: `auth` `key` (a key in a header, `header` names it), `bearer` (`Authorization: Bearer`) or `basic` (a user and a password). It writes the client, its registration with the timeouts and retries of the guide and the authentication option (the kernel sends the credential, read per call, only to the base address), the base-address setting, the secret setting for the key (and a user setting for `basic`), and a test against a recorded answer. A header that is not a credential but every call needs goes into the registration's fixed headers.
- A scheduled load or check: `add_job` with the module, the job's name, its tenancy (`perTenant` for tenant data), the schedule (`cron`, `timeZone`) and the working-day `calendar` of the service's country when it publishes on working days. A job runs again after a failure: write its work so that a rerun of the same occurrence changes nothing (upsert by the natural key).
- An event to send outside: no code; the application's webhook subscriptions deliver it (the webhooks screens, or the hub's `spec/events.md` section 9).
- A callback the service sends: the stack file's section "Incoming webhooks" (the kernel helper verifies the signature with a secret setting; the handler stores and answers fast, and a job does the work).
- Every table the integration stores into, including one that only holds its own state (a load log, a checked-record table, a last-loaded marker): `add_entity` with the module and the fields, never a hand-written entity class, store or migration. The tool writes the entity and its migration (and the rest the stack's `add-module` file lists); you then fill in the mapping and the tests. If `add_entity` returns an error, stop, report which call failed and the error in the hand-over, and ask the user how to go on; do not write the table by hand. Do not treat a tool failure as a reason to. What happens next (wait for a fix, change the design, or ship another way) is the user's decision, and a gap no tool covers is raised in step 2, not decided in step 3.
- Any other schema change: `add_migration`, as the `add-module` skill says.

Then write the mapping from the service's answer to the data, in the client and the job: parse what the documentation says, and treat everything else (a missing field, a day with no data, an answer for another date) as the requirements say, never by guessing.

## 4. Tests against recorded answers

1. Use the recordings the user gave you. Recording real answers is a call to the live service: do it only when the terms are read and allow it and the user says so, once, for the cases the requirements name; otherwise construct answers from the documentation's examples and mark them as constructed. Cover the cases the requirements name (a normal day, a day with nothing published, an outage, an unknown record) and keep the answers as test resources with the date they were recorded (the stack file's section "Recorded answers"). Never put a credential into a recording.
2. Give each requirement a test on the recordings: the data of a recorded day loads, a day with nothing loads nothing, a rerun changes nothing, an outage leaves the user's work possible and is retried.
3. No test calls the service. A manual check against the real service may exist for a maintainer, outside the tests.
4. Run the `checks` skill. Fix the cause of a failure, never the test or the recording.

## 5. Hand over

Tell the user which settings and secret settings the integration needs in each deployment (the settings screen sets them; a secret is never shown back), which jobs run when, and what the service's terms require (for example naming the source).
