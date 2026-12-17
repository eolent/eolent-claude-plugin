---
name: add-attachments
description: Let people attach files (a signed PDF, a receipt, a scan) to the records of an Eolent application, and open them again, with the record's own permissions, an audit entry for every opening, and a folder or an S3 bucket that is backed up. Use when the user asks for attachments, documents, uploads or files on a record, for example the contract register that should hold the signed contract.
---

# Add files to the records of an entity

## The stack

Read the stack file of the application's backend before the steps below. Tell the backend from the application's root: the `stack` of its `eolent.json`, or, without that file, `<Name>.slnx` for .NET:

- `dotnet` (.NET, eolent-dotnet): [dotnet.md](dotnet.md).
- `kotlin` (Kotlin / Spring Boot, eolent-kotlin): [kotlin.md](kotlin.md).

## 1. Check the tools

Call the `eolent` tool `list_modules`. It must answer for this folder, and the tool list must have `add_attachments`. If `add_attachments` is missing, the application is on an Eolent version before the files module: stop, tell the user the version it needs (the pinned one), and ask before changing any pin or regenerating anything. Read the application's `AGENTS.md`: it is the authority for the folder and the backup.

## 2. Before code: the decisions that are the user's

Ask, and wait for the answers, in one message:

1. **Which entity** gets files (a contract, a request). A new entity takes `attachments` in `add_entity`; one that exists takes `add_attachments`.
2. **Who may open and who may add.** The record's rules are the file's rules: whoever may read the record lists and opens its files, whoever may update it adds and removes. There is no permission of its own. An entity that cannot be updated (`noUpdate`) cannot have files. If the user wants a person who may only read to add files, the answer is to give that person the update permission, not a new permission.
3. **Where the files are kept.** A folder on a volume that is backed up with the database is the default. An S3-compatible bucket is for several hosts or a store the user already runs; the files are then **not in the database backup** and the bucket needs its own versioning (the stack file and the deployment guide say how). Never choose the bucket for the user.
4. **Limits.** The largest file (25 MiB by default) and the allowed types are settings of the deployment; say the defaults and ask whether they fit. Nothing scans files for viruses unless the application adds a scanner: say so.

**Stop here.** Items 1 to 4 end your turn: show the choices with the defaults, ask, and write nothing else in that answer. A session with no person to answer is not a yes. Do not call `add_attachments` or `add_entity` before the answer has come.

## 3. Generate

1. `add_attachments` with the module and the entity (or `attachments` on `add_entity`). It writes the controller and its test, adds the four operations (list, add, open and remove a file) and the dependency on the files module to the module's manifest, and wires the files module into the application; the module creates its own tables. If it returns an error, stop, report the call and the error, and ask the user; do not write the controller by hand.
2. `add_migration` (the `add-module` skill says how): the files module's tables arrive with the first migration after the module is added.
3. A web project (`web/` exists): the page of an entity whose definition says `"attachments": true` gets a _Files_ part, and its create form lets files be chosen and sent once the record is saved. For an entity whose page was generated before, change its web definition and regenerate with the web tools of the `add-module` skill. Do not edit the generated page by hand to add a file chooser.
4. The folder or the bucket for the deployment: the stack file says which setting names it, and the deployment guide (`deploy` skill) says the volume and the backup.

## 4. Tests

The tool wrote a test of the controller. Add what the requirements name: a person with the read permission lists and downloads but cannot add; a person without it gets nothing and no file name leaks; a file added to one tenant's record is not reachable from another's; a refused type and an over-size file are refused and leave no row. Run the `checks` skill. Fix the cause of a failure, never the test.

## 5. Hand over

Tell the user: which entity has files and who may do what; where the files are kept, and that **a restore needs the files as well as the database**. For a folder, say what the stack file says about the backup (.NET: the generated `backup.sh` copies the volume `files`; Kotlin: only a deployment with a `files` volume in its `deploy/compose.yaml` does, an older one does not, so the volume that holds the files folder must be added to the user's own backup). With a bucket the backup does not cover the files and the bucket needs versioning. Also: the size and type limits and how to change them; that each opening of a file is written to the audit log; that removed files stay 7 days before the content goes (the hub's `spec/files.md`, section 4); and that no virus scan is included.
