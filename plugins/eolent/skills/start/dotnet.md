# start: the .NET backend

The commands of the `start` skill for eolent-dotnet. The skill's `SKILL.md` says the order; this file says how. Eolent **0.2.0-alpha.2**: the templates `Eolent.Templates@0.2.0-alpha.2` and the command line `Eolent.Cli@0.2.0-alpha.2`.

The source of these steps is the getting-started page of eolent-dotnet: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/getting-started.md. When a step here and that page disagree, the page wins; tell the user.

**Package signatures.** The signature errors are NuGet's `NU3004`, `NU3018`, `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## Checks

- `dotnet --version`: 10.0 or later is needed (`dnx` comes with the .NET 10 SDK). If it is missing or older, give https://dotnet.microsoft.com/download and stop.
- `dotnet ef --version`: the migrations need the `dotnet-ef` tool. If it is missing, propose `dotnet tool install --global dotnet-ef` now and wait for the answer before you create the application: the `eolent` server that later runs the migrations starts with the session of the skill's step 4, and only sees a tool that was on the `PATH` when that session started. Global tools go to `~/.dotnet/tools` (`%USERPROFILE%\.dotnet\tools` on Windows); if `dotnet ef` is still not found after the install, that folder is not on the `PATH`: say so and let the user add it.

## Create

```bash
dotnet new install Eolent.Templates@0.2.0-alpha.2
DOTNET_NUGET_SIGNATURE_VERIFICATION=true dnx Eolent.Cli@0.2.0-alpha.2 --yes new <Name> --here   # add --web for the web project
```

The first command adds the Eolent templates to the user's `dotnet new` list. The second downloads `Eolent.Cli` from nuget.org (`--yes` answers `dnx`'s download question; the variable makes NuGet check the package's signature, which it skips on some platforms otherwise) and creates the application in the current folder. Set the variable only on this command: later commands from the shell run without it (see the `add-module` skill). The application's `.mcp.json` starts the server with `dnx Eolent.Cli@0.2.0-alpha.2 --yes mcp`.

## The reference identity provider

It lives in the eolent-dotnet repository. Propose cloning it at the pinned tag, outside the application folder (ask where; for example `$HOME/eolent-dotnet-0.2.0-alpha.2`):

```bash
git clone --depth 1 --branch v0.2.0-alpha.2 https://github.com/eolent/eolent-dotnet "$HOME/eolent-dotnet-0.2.0-alpha.2"
```

Its scripts are in `deploy/reference-idp` of that clone.

## First migration

First `dotnet restore` in the application's folder (show the command and wait for the user's yes, like the other commands; it downloads packages from nuget.org; run it without `DOTNET_NUGET_SIGNATURE_VERIFICATION`, like every command after creation; an `NU30xx` error stops you, as "Package signatures" says): on a fresh application `add_migration` fails with "Unable to retrieve project metadata" until the project is restored (dry run 3; an eolent-dotnet fix is pending). Then the `eolent` tool `add_migration` with the name `Initial`. It writes the files under `src/<Name>.Host/Migrations/`. Why the migration comes before the host: getting-started, step 5: https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.2/docs/getting-started.md#5-run-it-and-sign-in

## Run the host

As "Run it locally" of the application's `AGENTS.md` shows (`dotnet run --project src/<Name>.Host`). On macOS port 5000 is usually taken by the AirPlay Receiver; if it is, set `ASPNETCORE_URLS=http://127.0.0.1:5190` (the port of the getting-started page) and use that address from then on (for the web project too, `EOLENT_API_URL`).
