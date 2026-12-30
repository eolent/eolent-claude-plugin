# load: the .NET backend

The commands of the `load` skill for eolent-dotnet `0.2.0-alpha.19`. The skill's `SKILL.md` says the order; this file says how. The full description of the commands, the variables and the writers is [docs/load.md](https://github.com/eolent/eolent-dotnet/blob/v0.2.0-alpha.19/docs/load.md) of eolent-dotnet. `eolent` below is `dnx Eolent.Cli@<the application's version> --yes`.

## Describe

```bash
eolent db import --module <Name> [--provider postgresql|sqlserver] [--describe names.json]
```

It reads the database whose connection string is in `EOLENT_DB_CONNECTION` (or the variable that `--connection` names) and writes `import/<Name>.import.json` and `.md`. The owner answers in the `.json`; a repeat keeps the answers.

## Load project

```bash
eolent load add [--source <name>] [--describe names.json]
eolent migrations add AddLoadMap
```

`load add` makes `src/<App>.Load`, `load/mapping.json`, `load/gaps.md` and the load key in `load/load-key.env`, and keeps every file that exists. Show the migration before it is applied.

The writers of the add-on modules are not generated. Add to the load project's `Program.cs` and its references, at the application's Eolent version, for each module the application has: `Eolent.Parties.Load` with `AddPartiesLoadWriters()`, `Eolent.Invoicing.Load` with `AddInvoicingLoadWriters()` (and `AddInvoiceSumCheck` / `AddCreditNoteSumCheck` with the old table's columns), `Eolent.Payments.Load` with `AddPaymentsLoadWriters()` (the Invoicing module of the load program then has `AcceptsPaymentState = true`, as in the host). The load program registers what the host registers; Parties needs the setting `Parties:TombstoneSecret` of the host.

## Mapping

Entries and rules are as in `spec/load.md` section 3; `load/mapping.json` may hold comments. For the add-on modules:

- **Parties:** companies, people, memberships, relationship names, addresses. Doubtful data is loaded and marked; what the database cannot take is rejected.
- **Invoicing:** `Invoicing.Seller`, `Invoicing.TaxRate`, then `Invoicing.Invoice` (credit notes too, with `documentType` `creditNote` and `correctsInvoiceId`). `lines` and `vatRows` are JSON texts that one `query` builds (`json_agg` on PostgreSQL): a line's `taxRate` is `<source>:<tax rate entry>:<key>`. The printed parties are the `seller*` and `customer*` fields; fill them only with what the old document showed. Old figures are stored as they are.
- **Payments:** `Payments.Payment` with `invoiceId` (a `ref` to the invoice, not to a credit note), `amount`, `paidOn` or `paidAt`, `method`. Order the entries: the payments (`query` with `amount > 0`); then invoices only marked paid (`paidOnly` true, `query` of the paid invoices that have no payment row); then money given back (`amount < 0`, the same columns). `paymentsKnown` on the invoice entry, a column that is false for the invoices whose payments the old system does not know, keeps those unknown.

The checks are what the owner accepts the load by: read each with them.

## Commands

```bash
eolent load plan
eolent load duplicates
eolent load run
eolent load check
eolent load close --confirm        # only with the owner's yes
```

Each takes `--tenant <id>` (or `EOLENT_LOAD_TENANT`; a single-tenant application needs neither), `--mapping <file>`, `--json`; `--dry-run` writes nothing. `APP_CONNECTION` is the application's database, `EOLENT_LOAD_SOURCE` the old one (PostgreSQL; for another database, `--folder <folder>` with one `<table>.json` per table), `EOLENT_LOAD_KEY` the key for a run: `set -a; . load/load-key.env; set +a` in the same command that runs, without showing the file. The `eolent` command cannot ask for a confirmation; an option stands for the owner's yes.

`load/accepted.json` is an array of lines, each with a `reason` and either `check`, `group` and `difference`, or `entity` and `legacyId`, all as texts, taken from the report.

## Trial database

Make an empty database in the development server of the application (never another application's, and never the real one), set `APP_CONNECTION` to it for the trial commands only, apply the migrations (`eolent migrations apply`) and create the tenant as the `tenants-and-access` skill says. Drop it after the trial, on the owner's yes.
