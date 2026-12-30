# import-spreadsheet: the Kotlin backend

The commands of the `import-spreadsheet` skill for eolent-kotlin; `SKILL.md` says the order. The description is `docs/import.md` of eolent-kotlin at the application's version. When this file and it disagree, it wins; tell the user. `eolent` is `java eolent/Eolent.java` in the application's root.

## Add the import

```bash
java eolent/Eolent.java import add <Module> --entity <Entity> --dry-run
java eolent/Eolent.java import add <Module> --entity <Entity>
java eolent/Eolent.java web sync
```

The MCP tool is `add_import`. It writes `<Entity>Import.kt`, its queries and test, the permission and the operation in `module.json`, and `"import": true` in the definition; what it cannot find in an entity changed by hand it names and writes nothing. No migration is needed.

**The button.** In an application with a web project, a list screen written before the entity had an import gets it from `import add` (and from `web sync`): three lines in `<entity>.tsx`, plus `<entity>.import.tsx` and its test. The person's own edits are kept. When the screen was changed where the button goes, nothing of it is written and the report names the file: add the lines it names by hand, and show the person the difference. A screen that already has `<entity>.import.tsx` is left alone. Then run `web sync` once more, so the client has the import.

## Check

```bash
JAVA_HOME="$(java eolent/Eolent.java java-home)" && export JAVA_HOME && ./gradlew build     # the tests need Docker
npm test --prefix web
```

The limit of rows is the property `eolent.import.max-rows`.
