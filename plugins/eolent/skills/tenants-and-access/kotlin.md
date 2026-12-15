# tenants-and-access: the Kotlin backend

For eolent-kotlin `0.2.0-alpha.10` the tasks of this skill are HTTP calls of the hub's specification, the same on both backends. eolent-kotlin has no tutorial of its own: parts 3, 4 and 6 of the .NET tutorial have the calls and the answers to expect, with the Kotlin host's address (`http://localhost:8081`) in place of the .NET one: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.10/docs/tutorial-ticket-tracker.md

The reference identity provider's `login.sh` and `add-tenant.sh` are in `deploy/reference-idp` of the eolent-dotnet clone the `start` skill made. The host runs with the `local-idp` profile, as the `start` skill's [kotlin.md](../start/kotlin.md) says.
