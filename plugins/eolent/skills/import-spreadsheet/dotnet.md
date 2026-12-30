# import-spreadsheet: the .NET backend

The commands of the `import-spreadsheet` skill for eolent-dotnet; `SKILL.md` says the order. The description of `import add` is in `src/Eolent.Cli/README.md` of eolent-dotnet at the application's version. When this file and it disagree, it wins; tell the user. `eolent` is `dnx Eolent.Cli@<the application's version> --yes`.

## Add the import

```bash
eolent import add --module <Module> --entity <Entity> --dry-run
eolent import add --module <Module> --entity <Entity>
eolent web sync                       # types the client; the application's web project at a version with the import
```

The MCP tool is `add_import`. It writes the endpoint, its queries and tests, the permission and the manifest operation, and `"import": true` (with `importKey` when the entity has a key) in the definition. Code changed by hand is edited only where it is recognised; the report names what to add by hand. No migration is needed. **`web sync` does not add the button to a screen that exists.** The screens command writes it, but refuses to overwrite a screen and then writes nothing. So, with the application committed, move `web/src/modules/<module>/<entity>.tsx` aside and write it again:

```bash
git mv web/src/modules/<module>/<entity>.tsx web/src/modules/<module>/<entity>.before.txt
npx --package @eolent/web@<the application's version> eolent-web screens \
  --definition src/<Name>.<Module>/entities/<Entity>.json --web web
git diff --no-index web/src/modules/<module>/<entity>.before.txt web/src/modules/<module>/<entity>.tsx
```

On an unchanged screen the difference is three lines: the import of `use<Entity>Import`, its call and `importRows` given to the list page. If the person changed the screen, take the old file back and add those three lines to it. Delete the `.before.txt` file. The command also writes `<entity>.import.tsx` and its test.

## Check

```bash
dotnet build && dotnet test                  # the import tests need Docker and are skipped without it
npm test --prefix web
```

The limit of rows is the setting `Eolent:Import:MaxRows`.
