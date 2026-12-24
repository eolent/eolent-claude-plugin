# add-integration: the .NET backend

The commands of the `add-integration` skill for eolent-dotnet `0.2.0-alpha.15`. The skill's `SKILL.md` says the order; this file says how.

**Package signatures.** The signature errors are NuGet's `NU3028`, `NU3037` and any other `NU30xx`. Never set `DOTNET_NUGET_SIGNATURE_VERIFICATION=false`.

## Integration guide

`docs/integrations.md` of eolent-dotnet at the application's version (`search_docs` finds it): the typed client and its registration (`Eolent.Kernel.Http`), timeouts, retries and the circuit breaker, the base-address and secret settings, the test helper for recorded answers. Background jobs: `eolent job add` (`add_job`) and the hub's `spec/jobs.md`.

## Incoming webhooks

The incoming-webhook helper of the kernel (the guide's section on incoming webhooks): put it on the module's endpoint with the name of the secret setting that holds the sender's signing secret; the handler stores what arrived and answers, and a job does the work.

## Recorded answers

`add_client` writes the test project's first recorded answer and its test; put further recordings next to it (the test project's `Recorded/<Service>/` folder) and serve them with the same test helper.
