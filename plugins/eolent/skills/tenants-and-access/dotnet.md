# tenants-and-access: the .NET backend

For eolent-dotnet `0.2.0-alpha.17` the tasks of this skill are parts 3, 4 and 6 of the tutorial: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.17/docs/tutorial-ticket-tracker.md

The reference identity provider's `login.sh` and `add-tenant.sh` are in `deploy/reference-idp` of the eolent-dotnet clone the `start` skill made.

**Own records.** The command line the `start` skill used (`dnx Eolent.Cli@<the application's version> --yes entity add <Entity> --module <Module> --field ... --owned person|department`). It writes the owner column, the filter, `<Module>.<Plural>.ReadAll` and `.WriteAll` and a test that a second person gets `404`; it refuses a field named like the owner column and `--owned department` with `--server departmentId` (a `--server` field is one the client never sends; the department of a row is named by the client, so it cannot be one). These command lines work only from the first Eolent release that lists `--owned` (see the check in SKILL.md); on an application made by an earlier release that does not list it, the flag is refused.
