# deploy: the Kotlin backend

For eolent-kotlin `0.2.0-alpha.10` the deployment guide is the application's own `DEPLOYMENT.md`, with the kit in `deploy/` (`compose.yaml` with the database, a one-shot `migrate` service, the host and Caddy; `.env.example`; `backup.sh`, `restore-drill.sh` and `restore.sh`). Its sections: 2 fills in `deploy/.env` (on the server), 3 starts it (the `migrate` service first) and creates the first tenant from the seed lines of `.env`, 5 the backups and the restore drill. `deploy/.env`'s `COMPOSE_PROFILES` picks the public service: `api`, or `web` when the application has a web project.

## The identity provider

The application's `AGENTS.md`, section "Sign in in production" and its "Known gotchas with identity providers", says what the provider must do and which settings of `deploy/.env` point the host and the web project at it. Go through it with the user; if someone else runs the provider, ask them for exactly what it lists. An application made by `0.2.0-alpha.5` has no such section: read it in the template at the pinned tag, https://github.com/eolent/eolent-kotlin/blob/v0.2.0-alpha.10/cli/eolent-cli/src/main/templates/application/AGENTS.md.tmpl (the `{{...}}` placeholders are the application's names).

## Check it

1. `docker compose ps`: `migrate` exited 0, the database and the host healthy, `caddy` (or `web`) running.
2. A token of the administrator from the provider, then `curl -H "Authorization: Bearer $TOKEN" https://<domain>/api/v1/me/access`: it names the tenant. Keep the token in a variable or a file, never in the conversation. A 401 is one of the gotchas of that section.
3. Sign in in the browser and create a record, as the user did locally.
4. `bash backup.sh && bash restore-drill.sh` in `deploy/`: PASS.
