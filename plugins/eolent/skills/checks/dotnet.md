# checks: the .NET backend

The commands of the `checks` skill for eolent-dotnet `0.2.0-alpha.17`, as the application's `AGENTS.md` section "Checks" writes them; when they differ, that section wins.

1. `dotnet build` in the application's root.
2. `dotnet test`.
3. The manifest check: `dotnet run --project src/<Name>.Host -- --manifests=check` in Development, exactly as that section writes it.

**Package signatures.** The signature errors are NuGet's `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

**Lock files.** A new project needs its `packages.lock.json` committed.

**The conformance suite.** The tutorial's part 8 has the commands: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.17/docs/tutorial-ticket-tracker.md
