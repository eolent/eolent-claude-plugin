# add-attachments: the .NET backend

The commands of the `add-attachments` skill for eolent-dotnet `0.2.0-alpha.14`. The skill's `SKILL.md` says the order; this file says how.

**Package signatures.** The signature errors are NuGet's `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## The place of the files

`Eolent:Files:Folder` (the environment variable `Eolent__Files__Folder`): `add_attachments` sets it for Development; in production the generated `deploy/compose.yaml` puts it on the volume `files`, which `backup.sh` copies next to the dumps and which `restore.sh` and the drill check. The host does not start in production without a place.

For an S3-compatible bucket set in `deploy/.env` `FILES_FOLDER=` (empty), `FILES_S3_BUCKET` and, as the store needs, `FILES_S3_ENDPOINT`, `FILES_S3_REGION`, `FILES_S3_PREFIX`, `FILES_S3_PATHSTYLE`, `FILES_S3_ACCESSKEY` and `FILES_S3_SECRETKEY` (a secret of the deployment, never in code). The files are then not in the backup; the application's `DEPLOYMENT.md` names the two bucket rules (expire noncurrent versions, abort incomplete multipart uploads). Needs a release that has the S3 store; check `search_docs` for "S3" before promising it.

## Guide

`src/Eolent.Files/AGENTS.md` of eolent-dotnet at the application's version (`search_docs` finds it) and the section "Files of records" of the application's `DEPLOYMENT.md`.
