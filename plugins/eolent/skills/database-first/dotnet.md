# database-first: the .NET backend

The commands of the `database-first` skill for eolent-dotnet; `SKILL.md` says the order. The full description is `docs/database-first.md` of eolent-dotnet at the application's version, and `src/Eolent.Cli/README.md` there, section "Reading an existing database". When this file and those disagree, they win; tell the user. `eolent` below is `dnx Eolent.Cli@<the application's version> --yes`. PostgreSQL and SQL Server.

## Application

```bash
eolent new <Name> --auth own --web --here       # with --tenancy multi for several organisations
```

The import needs no running host. For SQL Server, add the package `Eolent.Kernel.Data.SqlServer` at the application's version, replace `UseEolentPostgreSql` with `UseEolentSqlServer` in `Program.cs`, and build before the import: the command takes the driver from the built application.

## Read-only user

The owner runs these as the owner of the database, on the copy, with a password they choose and do not tell you:

```sql
-- PostgreSQL
CREATE ROLE reader LOGIN PASSWORD '<a password>';
GRANT USAGE ON SCHEMA <schema> TO reader;
GRANT SELECT ON ALL TABLES IN SCHEMA <schema> TO reader;

-- SQL Server
CREATE LOGIN reader WITH PASSWORD = '<a password>';
CREATE USER reader FOR LOGIN reader;
GRANT SELECT, VIEW DEFINITION ON SCHEMA::<schema> TO reader;
```

## Connection

The owner writes this file outside the repository, in their own editor, and protects it (`chmod 600`):

```bash
# PostgreSQL
EOLENT_DB_CONNECTION='Host=<host>;Port=5432;Database=<database>;Username=reader;Password=<their password>'
# SQL Server
EOLENT_DB_CONNECTION='Server=<host>;Database=<database>;User ID=reader;Password=<their password>;Encrypt=True'
```

Source it in the same command that uses it, and never show it: `set -a; . <file>; set +a; eolent db import ...`. Instead of a file, the owner can run the import in their own terminal: without the variable the command asks for the connection and does not echo it.

## Import

```bash
eolent db import --module <Name> --schema <schema> --tables <table>,<table> --dry-run
eolent db import --module <Name> --schema <schema> --tables <table>,<table>
eolent db import --module <Name> --provider sqlserver --schema <schema> --tables <table>,<table>
```

`--describe <file>` takes names and the meaning of codes from a file the owner already has.

## Generate

```bash
eolent db import --module <Name> --generate --ui     # --ui needs the web project
```

It reads the report alone. In a host with its own tokens it also maps the access endpoint the screens ask. While a question is open it names it and writes nothing. A module that refers to another is generated after it. In a multi-tenant application set the line the command prints for the bound tenant.

## Check

```bash
dotnet build
dotnet test                       # the database tests need Docker
```

## Run

The owner runs the adoption script and the grants (on PostgreSQL `psql -v ON_ERROR_STOP=1 -f import/<Module>.adopt.postgresql.sql`, on SQL Server `sqlcmd -I -b -i ...`, outside a transaction), then, with their own user in a second file or shell:

```bash
set -a; . <file with APP_CONNECTION>; set +a
ASPNETCORE_ENVIRONMENT=Development eolent migrations add Initial
ASPNETCORE_ENVIRONMENT=Development dotnet run --project src/<Name>.Host -- --migrate
npm install --prefix web && eolent web sync
ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS=http://localhost:5080 dotnet run --project src/<Name>.Host
EOLENT_API_URL=http://localhost:5080 npm --prefix web run dev
```

The generator writes no sign-in. Show the owner the section "Sign-in" of `docs/database-first.md`, which has a trial sign-in for Development only that reads its password from `TRIAL_PASSWORD`, set by the owner in their shell. Say that it is replaced before anybody else uses the application.

## Writing

In the report, per entity: `writing.enabled`, `writing.otherApplicationKeepsOtherDataUpToDate` `no`, `writing.otherApplicationStoppedWriting`, and an answer for every required column. A module that exists is not rewritten: remove it with `git` and generate again.

## Going back

The owner runs `import/<Module>.rollback.postgresql.sql` (or `.sqlserver.sql`) as the owner of the tables. It takes away the added columns and leaves the application's own tables (audit, settings, outbox and the rest), which the owner removes after it, with the two users. On PostgreSQL:

```sql
DROP SCHEMA eolent CASCADE;      -- the application's own tables only
DROP OWNED BY eolent_app;        -- the grants
DROP ROLE eolent_app;
DROP OWNED BY reader;
DROP ROLE reader;
```
