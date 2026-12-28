# tenants-and-access: the Kotlin backend

For eolent-kotlin `0.2.0-alpha.19` the tasks of this skill are HTTP calls of the hub's specification, the same on both backends. eolent-kotlin has no tutorial of its own: parts 3, 4 and 6 of the .NET tutorial have the calls and the answers to expect, with the Kotlin host's address (`http://localhost:8081`) in place of the .NET one: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.19/docs/tutorial-ticket-tracker.md

The reference identity provider's `login.sh` and `add-tenant.sh` are in `deploy/reference-idp` of the eolent-dotnet clone the `start` skill made. The host runs with the `local-idp` profile, as the `start` skill's [kotlin.md](../start/kotlin.md) says.

**Own records.** `java eolent/Eolent.java entity add <Entity> --module <Module> --field ... --owned person|department` (also on `module add`). It writes the row class (`PersonOwnedEntity` or `DepartmentOwnedEntity`) with its filter, `<Module>.<Plural>.ReadAll` and `.WriteAll`, the owner column in both databases' migrations and a test that a second person gets `404`. Departments are kept by the identity module (`/api/v1/departments`, `GET /api/v1/me/departments`). These command lines work only from the first Eolent release that lists `--owned` (see the check in SKILL.md); on an application made by an earlier release that does not list it, the flag is refused.
