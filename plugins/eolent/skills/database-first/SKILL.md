---
name: database-first
description: Put an Eolent application with screens, sign-in and permissions over the tables of an existing PostgreSQL, MySQL or SQL Server database that another application may keep using, with eolent db import. Use when the user has a database and wants screens or an API over it, without moving the data. To copy old data into Eolent's own tables instead, this is not the skill.
---

# Screens over an existing database

Eolent reads the database, the owner answers what a database cannot say, and Eolent writes a module over the **same tables**: nothing is copied or moved. The other application goes on unchanged. The rules are the hub's [ADR 0018](https://github.com/eolent/eolent/blob/main/docs/adr/0018-imported-entities.md); the commands and their limits are in the backend's `docs/database-first.md`, which the stack file names.

**This needs an Eolent release after `0.2.0-alpha.20`.** Releases up to that one have no `db import --generate`. Look at the application's version first; with an older one, say so and stop.

## The stack

The application's stack is the `stack` of its `eolent.json` (without that file, `<Name>.slnx` means .NET). With no application yet, ask which backend: .NET reads PostgreSQL and SQL Server, Kotlin / Spring Boot reads PostgreSQL and MySQL 8.4 and 9.7. Then read [dotnet.md](dotnet.md) or [kotlin.md](kotlin.md) and use it wherever this file says "the stack file".

## Rules that hold in every step

- **No password in the conversation or in a file of yours.** Never ask for one, never offer to keep it. The owner types it in their own shell, or writes the connection string into a file outside the repository that you source without reading (stack file, "Connection"). Never print the file or the variable.
- **A user that may only read** does the import. Give the owner the statements of the stack file's section "Read-only user"; they run them.
- **You change no database of theirs.** The adoption script, the rollback, the grants and the database users are run by the owner, after they read them. Do not run them, also when asked to: show the command. Your own statements against their database are none.
- **A copy first.** Every step below is done on a copy of the database until the owner has seen the screens and the other application has run on the adopted copy. The live database is a second, separate decision.
- **The report and the screens hold business data.** Say names of tables and columns, counts and codes; do not paste rows.

## 1. Ask first

Ask these together, in plain words, and wait:

1. **Who writes these tables** besides the new screens: which applications, scripts, people with SQL? Whoever else writes is not checked by Eolent, and its changes are not in Eolent's history.
2. **Read only, or also change?** Recommend reading only at the start; writing is switched on later, per kind of record.
3. **A copy or the live database?** A copy. Who can make one, and may it hold real personal data where it will be?
4. **Backup:** is there one of the live database, and has anybody restored it? Without that, stop before the adoption script reaches the live database.
5. **Which tables**, by area: the ten a person works with are better than all of them. Tables that belong together (orders and their lines, customers and orders, where the customer's page should list the orders) go into one module; a module is not merged with another later.
6. **What the application is for and who signs in**, and one organisation or several (`--tenancy`).

## 2. The application

Make one if there is none (stack file, "Application"), as the `start` skill does for its checks. Commit what exists before every step that writes files, so that going back is `git`.

## 3. Read the database

The stack file's sections "Read-only user", "Connection" and "Import". The first run is `--dry-run`: show the list of files. The import writes the report (`import/<Module>.import.json` to answer, `.md` to read) and the adoption and rollback scripts, and changes nothing in the database.

## 4. Answer the report, question by question

Read `import/<Module>.import.md`. Take the open questions **one at a time**, the ones that stop the next step first, in the owner's words, not the report's: say what you saw (the column, its type, the counts, the codes), say what you propose and why, wait, then write their answer into the `.json`. Do not answer what only they know: what a code means, which column is the time of change, whether the other application would break, whether a key is a number people use. An answer you guessed is worse than an open question.

After the questions that block, go through what people will see (the report's own list): what names a record, codes without a name, list columns, what the search finds. Show what was left out (views, composite keys, unsupported column types, tables that look like a secret) and ask whether anything there matters.

Run the same `db import` again until its `Next:` line offers `--generate`. It keeps the answers. What the report still lists then is needed only to switch writing on, to name codes or to show a key as a number.

## 5. Generate and check

The stack file's sections "Generate" and "Check". Show the files written, then build and test. A test that fails is a finding to report, not something to patch in the database.

## 6. The adoption script, on the copy

Without it the module does not work: it adds the column `eolent_id` (and a version column on SQL Server and MySQL) to the imported tables. Read `import/<Module>.adopt.<database>.sql` and its header with the owner: what it adds, how long it may take, what it asks about the other application (triggers, `SELECT *`, inserts without column names). Then **the owner** runs it on the copy, then the other application's own tests or a person's usual work on that copy. Then they create the application's own database user (another one than the reader) and run the grants of the report.

## 7. Run it and look

The stack file's section "Run". The owner signs in and compares a list and a record with what the old application shows: names, codes, dates and times (a time without a zone is read as UTC unless the zone is set), money, references. Fix the answers, delete the generated module (`git`), and generate again; a module that exists is never rewritten.

## 8. Writing, later

Only when the owner says which kind of record, that the other application does not compute or check anything on it, and that one program writes it. Then `writing` in the report (stack file, "Writing"). Try it on the copy.

## 9. The live database

A separate yes, after section 7: backup taken and known to restore, a quiet time, the owner runs the same scripts there, then the application points at it. `eolent db import` is run again against the live one to see that nothing differs from the copy; a difference is a stop.

## 10. What cannot be done yet

Say what applies before the owner counts on it:

- nothing is deleted through Eolent;
- the other application's changes are not in the history, and it can overwrite a change made in Eolent from a form opened earlier;
- its business rules (totals, stock, e-mails) do not run;
- views, tables without a primary key, composite primary keys, partitioned and foreign tables, and some column types are not imported;
- a record page lists only related records of the same module; a module is never merged or rewritten: a new column later is added by hand or the module generated anew;
- users and sign-in of the old application are not taken over, and the generator writes no sign-in of your own;
- no other database than PostgreSQL, MySQL (Kotlin) and SQL Server (.NET).

## 11. Going back

Stop the new application. The owner runs `import/<Module>.rollback.<database>.sql`, which removes what the adoption added, then removes the application's database user, its own schema and the read-only user (the stack file's section "Going back"), and you remove the module with `git`. The data of the old tables stays as it is; what was changed through Eolent's screens stays changed.

## Hand over

Say: which tables are in which module, what is read-only and what writes, where the report and the scripts are, what the owner ran on which database and when, what was left out, who must not write what, and how to go back.
