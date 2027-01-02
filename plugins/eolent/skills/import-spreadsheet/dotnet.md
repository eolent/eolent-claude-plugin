# import-spreadsheet: the .NET backend

The commands of the `import-spreadsheet` skill for eolent-dotnet; `SKILL.md` says the order. The description of `import add` is in `src/Eolent.Cli/README.md` of eolent-dotnet at the application's version. When this file and it disagree, it wins; tell the user. `eolent` is `dnx Eolent.Cli@<the application's version> --yes`.

## Add the import

```bash
eolent import add --module <Module> --entity <Entity> --dry-run
eolent import add --module <Module> --entity <Entity>
eolent web sync                       # types the client; the application's web project at a version with the import
```

The MCP tool is `add_import`. It writes the endpoint, its queries and tests, the permission and the manifest operation, and `"import": true` (with `importKey` when the entity has a key) in the definition. Code changed by hand is edited only where it is recognised; the report names what to add by hand. No migration is needed.

**The button.** In an application with a web project, a list screen written before the entity had an import gets it from `import add` (and from `web sync`): three lines in `<entity>.tsx`, plus `<entity>.import.tsx` and its test. The person's own edits are kept. When the screen was changed where the button goes, nothing of it is written and the report names the file (`eolent-web import` exits with 3): add the lines it names by hand, and show the person the difference. A screen that already has `<entity>.import.tsx` is left alone, also when the person took the button away. Then run `web sync` once more, so the client has the import.

## Check

```bash
dotnet build && dotnet test                  # the import tests need Docker and are skipped without it
npm test --prefix web
```

The limit of rows is the setting `Eolent:Import:MaxRows`.
