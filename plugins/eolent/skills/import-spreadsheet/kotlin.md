# import-spreadsheet: the Kotlin backend

The commands of the `import-spreadsheet` skill for eolent-kotlin; `SKILL.md` says the order. The description is `docs/import.md` of eolent-kotlin at the application's version. When this file and it disagree, it wins; tell the user. `eolent` is `java eolent/Eolent.java` in the application's root.

## Add the import

```bash
java eolent/Eolent.java import add <Module> --entity <Entity> --dry-run
java eolent/Eolent.java import add <Module> --entity <Entity>
java eolent/Eolent.java web sync
```

The MCP tool is `add_import`. It writes `<Entity>Import.kt`, its queries and test, the permission and the operation in `module.json`, and `"import": true` in the definition; what it cannot find in an entity changed by hand it names and writes nothing. No migration is needed. `web sync` does not add the button to a screen that exists, and `eolent-web screens` refuses to overwrite one: with the application committed, move `<entity>.tsx` aside, run `npx --package @eolent/web@<the application's version> eolent-web screens --definition <definition> --web web`, and compare the two; keep the person's changes and add the three lines of the import to them.

## Check

```bash
JAVA_HOME="$(java eolent/Eolent.java java-home)" && export JAVA_HOME && ./gradlew build     # the tests need Docker
npm test --prefix web
```

The limit of rows is the property `eolent.import.max-rows`.
