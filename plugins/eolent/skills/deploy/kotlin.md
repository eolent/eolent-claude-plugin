# deploy: the Kotlin backend

For eolent-kotlin `0.2.0-alpha.5` the deployment guide is the application's own `DEPLOYMENT.md`, with the kit in `deploy/` (`compose.yaml` with the database, a one-shot `migrate` service, the host and Caddy; `.env.example`; `backup.sh`, `restore-drill.sh` and `restore.sh`). Its sections: 2 fills in `deploy/.env` (on the server), 3 starts it (the `migrate` service first) and creates the first tenant from the seed lines of `.env`, 5 the backups and the restore drill. `deploy/.env`'s `COMPOSE_PROFILES` picks the public service: `api`, or `web` when the application has a web project.

## The identity provider

An application made by `0.2.0-alpha.5` has no "Sign in in production" in its `AGENTS.md`; this is what it needs. Settings in `deploy/.env`:

- `EOLENT_JWT_ISSUER_URI`: the provider's issuer, exactly as the tokens' `iss` has it (a trailing slash, http against https, another host or port all give 401). The host fetches the keys from there, so its container must reach it. Use https in production: the host accepts an http issuer, but the browser's sign-in needs a secure page.
- `EOLENT_JWT_AUDIENCE`: the id of the API at the provider (ZITADEL: the project id). Tokens without it in `aud` are refused.
- `WEB_CLIENT_ID` and `WEB_SCOPE` (with `COMPOSE_PROFILES=web`): a **public client** (authorization code with PKCE, no secret, refresh token grant allowed), redirect URI `https://<domain>/callback`, post-logout redirect URI `https://<domain>`. `WEB_SCOPE` is `openid profile email`, the audience scope (ZITADEL: `urn:zitadel:iam:org:project:id:<project id>:aud`) and `offline_access`.
- `EOLENT_TENANTS_SEED_0_*`: the first tenant's id must be the `tenant_id` the provider puts into its people's tokens; the administrator's address is the one the first sign-in binds. `EOLENT_IDENTITY_BOOTSTRAP_HOST_OPERATORS_0_*`: the `iss` and `sub` of the first host operator's token.

What the provider must do (if someone else runs it, ask them for exactly this):

- issue **JWT** access tokens (ZITADEL: the JWT token type on the application; opaque tokens give 401);
- put `tenant_id` (the tenant's UUID), `email` and `email_verified` into the **access token** (a claim action or token enrichment; ZITADEL puts the e-mail claims in the id token only, and its organisation claim is not a tenant id). Other claim names are the settings `eolent.identity.sign-in.claims.*` (`tenant`, `email`, `email-verified`).

Nobody signs in without an invitation: `eolent.identity.sign-in.auto-provision` is `false` in the application's `src/main/resources/application-production.properties` (the profile the image runs). The seed invites the first administrator, who invites the rest.

## Check it

1. `docker compose ps`: `migrate` exited 0, the database and the host healthy, `caddy` (or `web`) running.
2. A token of the administrator from the provider, then `curl -H "Authorization: Bearer $TOKEN" https://<domain>/api/v1/me/access`: it names the tenant. Keep the token in a variable or a file, never in the conversation. A 401 is one of the points above.
3. Sign in in the browser and create a record, as the user did locally.
4. `bash backup.sh && bash restore-drill.sh` in `deploy/`: PASS.
