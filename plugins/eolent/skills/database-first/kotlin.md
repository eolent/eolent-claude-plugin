# database-first: the Kotlin backend

The commands of the `database-first` skill for eolent-kotlin; `SKILL.md` says the order. The full description is `docs/database-first.md` of eolent-kotlin at the application's version, and its `README.md`, section "Reading an existing database". When this file and those disagree, they win; tell the user. `eolent` below is `java eolent/Eolent.java` in the application's root. PostgreSQL and MySQL 8.4 and 9.7.

## Application

```bash
java "${CLAUDE_PLUGIN_ROOT}/launcher/Eolent.java" new <Name> --here     # --database mysql for MySQL; --tenancy multi for several organisations
java eolent/Eolent.java web add --auth own                                # before the module, so that it gets screens
```

Check the JDK first as the `start` skill's Kotlin file says. On MySQL the import needs the MySQL driver, which no Eolent artifact holds: build the application first (`./gradlew bootJar`) or name a jar with `--driver`.

## Read-only user

The owner runs these as the owner of the database, on the copy, with a password they choose and do not tell you:

```sql
-- PostgreSQL
CREATE ROLE reader LOGIN PASSWORD '<a password>';
GRANT USAGE ON SCHEMA <schema> TO reader;
GRANT SELECT ON ALL TABLES IN SCHEMA <schema> TO reader;

-- MySQL (it shows triggers only to a user with TRIGGER)
CREATE USER 'reader'@'%' IDENTIFIED BY '<a password>';
GRANT SELECT, TRIGGER ON <database>.* TO 'reader'@'%';
```

## Connection

The owner writes this file outside the repository, in their own editor, and protects it (`chmod 600`). The value is a JDBC URL; a password with `&`, `#`, `%` or `+` is percent-encoded:

```bash
EOLENT_DB_CONNECTION='jdbc:postgresql://<host>:5432/<database>?user=reader&password=<their password>'
# MySQL: jdbc:mysql://<host>:3306/<database>?user=reader&password=<their password>
```

Source it in the same command that uses it, and never show it: `set -a; . <file>; set +a; java eolent/Eolent.java db import ...`. Instead of a file, the owner can run the import in their own terminal: without the variable the command asks for the connection and does not echo it.

## Import

```bash
java eolent/Eolent.java db import --module <Name> --schema <schema> --tables <table>,<table> --dry-run
java eolent/Eolent.java db import --module <Name> --schema <schema> --tables <table>,<table>
```

On MySQL `--schema` is the database of the URL when left out. `--describe <file>` takes names and the meaning of codes from a file the owner already has.

## Generate

```bash
java eolent/Eolent.java db import --module <Name> --generate --ui
```

It reads the report alone. While a question is open it writes nothing. A module that refers to another is generated after it.

## Check

```bash
JAVA_HOME="$(java eolent/Eolent.java java-home)" && export JAVA_HOME && ./gradlew build     # the database tests need Docker
```

## Run

The owner runs the adoption script and the grants (`psql -v ON_ERROR_STOP=1 -f import/<Module>.adopt.postgresql.sql`; MySQL `mysql --host <host> --user <owner> --password <database> < import/<Module>.adopt.mysql.sql`, never with `--force`). The host makes its own tables when it starts, with the application's database user (on MySQL in the database `eolent` of the same server), whose values the owner sets in their shell as `DB_URL`, `DB_USER` and `DB_PASSWORD`. Then `./gradlew bootRun --args='--spring.profiles.active=dev'`, and for the web project `npm install --prefix web`, `java eolent/Eolent.java web sync`, `npm --prefix web run dev`.

The generator writes no sign-in. Show the owner the section "Sign-in" of `docs/database-first.md`, which has a trial sign-in for the profile `dev` only that reads its password from `TRIAL_PASSWORD`, set by the owner in their shell. Say that it is replaced before anybody else uses the application.

## Writing

In the report, per entity: `writing.enabled`, `writing.otherApplicationKeepsOtherDataUpToDate` `no`, `writing.otherApplicationStoppedWriting`, and an answer for every required column. A module that exists is not rewritten: remove it with `git` and generate again.

## Going back

The owner runs `import/<Module>.rollback.postgresql.sql` (or `.mysql.sql`), then drops the application's database user and the schema or database `eolent` (it holds only the application's own tables).
