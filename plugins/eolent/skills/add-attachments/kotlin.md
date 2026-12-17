# add-attachments: the Kotlin backend

The commands of the `add-attachments` skill for eolent-kotlin `0.2.0-alpha.12`. The skill's `SKILL.md` says the order; this file says how. The same commands are in the application's `AGENTS.md` and, after the module exists, in the module's own `AGENTS.md` (`get_module_guide`).

**Package signatures.** The Kotlin tooling's hash errors are named in the `start` skill's [kotlin.md](../start/kotlin.md) ("Package signatures"). Stop on any of them and show the user the error.

## The place of the files

`eolent.files.folder` (`EOLENT_FILES_FOLDER`): `add_attachments` sets `./files` under the dev profile only; production has none and the host does not start without one. Name a folder on a volume that is backed up with the database. The generated Kotlin deployment does not yet copy that folder in its backup script: say so to the user and make the volume part of their backup.

For an S3-compatible bucket set `eolent.files.s3.bucket` (`EOLENT_FILES_S3_BUCKET`) instead, with `endpoint`, `region`, `prefix`, `path-style`, `access-key` and `secret-key` as the store needs (a secret of the deployment, never in code). The files are then not in the database backup, and the bucket needs versioning, a rule that expires noncurrent versions and a rule that aborts incomplete multipart uploads (`docs/files.md`). Needs a release that has the S3 store; check `search_docs` for "S3" before promising it.

## Guide

`docs/files.md` of eolent-kotlin at the application's version (`search_docs` finds it).
