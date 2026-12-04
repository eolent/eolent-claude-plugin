# deploy: the Kotlin backend

For eolent-kotlin `0.2.0-alpha.5` the deployment guide is the application's own `DEPLOYMENT.md`, with the kit in `deploy/` (`compose.yaml` with the database, a one-shot `migrate` service, the host and Caddy; `.env.example`; `backup.sh`, `restore-drill.sh` and `restore.sh`); nothing here adds to it. `deploy/.env`'s `COMPOSE_PROFILES` picks the public service: `api`, or `web` when the application has a web project.
