---
name: load
description: Lead the owner of an old application through moving its data into an Eolent application: describe the old database, write the mapping, plan, a trial run into an empty database, check and corrections, the real run, a second run, close, and what the accountant confirms. Use when the user wants to load, migrate or transfer existing data (customers, invoices, payments and other records) into an Eolent application.
---

# Load the data of an old application

A load moves the records of an old application into an Eolent application. It is a program of the application, `src/<App>.Load`, that goes through the modules, so their rules hold. Its contract is the hub's [`spec/load.md`](https://github.com/eolent/eolent/blob/main/spec/load.md); its mapping format is that document's section 3.

## The stack

A load exists for .NET applications only. The application's stack is the `stack` of its `eolent.json` (without that file, `<Name>.slnx` means .NET). Read [dotnet.md](dotnet.md) and use its commands wherever this file says "the stack file". For a Kotlin application, say that the load is not there yet and stop.

## Rules that hold in every step

- **Secrets never enter the conversation.** Connection strings and the load key are set by the owner in their own shell or in a file outside the repository. Do not ask for a password, do not print a variable or a key file, and do not read `load/load-key.env`. If a variable is missing, say its name and let the owner set it.
- **The old database is only read.** You reach it only through the commands of this skill. Ask the owner for a database user who can only read, and tell them when `plan` says the user can write. Never run your own statement that writes against it.
- **The real run and `close` need the owner's explicit yes**, each one, given in this conversation after they have seen what it will do. A yes for the trial is not a yes for the real run. The options that confirm without a terminal (`--confirm`, `--confirm-changes`) and those that overwrite or delete (`--overwrite`, `--delete-gone`) are passed only with that yes.
- **The reports hold personal data.** `load/report/`, `load/users.csv` and `load/merge.csv` stay on the owner's machine. Say counts, codes and amounts in the conversation, not names; open a report only when the owner asks.

## 1. Describe the old database

Ask where the old data is (a copy is better than production; production only when the owner says so for this run) and what the old application does with it. Describe it with the stack file's section "Describe". The owner answers the questions the description marks; do not guess them.

Ask these, because no description says them:

- Which time zone the old moments without one are in.
- Which columns are secret and are never read.
- **Payments:** does the old database say what was paid? Which tables hold payments, and is there only a "paid" mark for some invoices? An invoice is shown as unpaid only when the old data gives payments; where it says nothing, the state stays unknown.
- **Money given back:** are there negative payments? Are they refunds?
- **Printed documents:** does the old database keep the name, address and tax numbers of seller and customer as they were printed? If not, the invoices show today's data and are marked.
- Which totals the owner or the accountant will compare (by seller, year and currency for invoices).

## 2. The application and the mapping

The application must have the modules that take the data, at one Eolent version; use `add-module` for what is missing. Then make the load project and the first mapping with the stack file's section "Load project". Read `load/gaps.md` and finish `load/mapping.json`: one entry per table and entity, every required field, the checks. The stack file's section "Mapping" says what the modules of Parties, Invoicing and Payments need. Show the owner the mapping in words, entry by entry, and the gaps; wait for their answers.

## 3. Plan

Run `plan` (stack file, "Commands"). It reads everything and writes nothing. Go through what would be rejected, marked, merged and left out with the owner, with the counts. Correct the mapping or ask the owner to correct the old data, and plan again, until what remains is what they expect. Duplicates: run `duplicates`, the owner confirms the groups in `load/merge.csv`.

## 4. Trial run

A plan does not see unique values, references or the rules of the modules. Run the load into an **empty database that is thrown away** (stack file, "Trial database"): never the application's real one. Then `check`.

## 5. Check and corrections

`check` compares the old and the new data. It passes only when every difference, rejected row and conflict is zero or accepted by the owner in `load/accepted.json` with a reason (the stack file says its form). Never add a line there yourself without the owner's words for the reason. Fix the mapping, throw the trial database away, run again. Look at a few loaded records and a printed invoice with the owner.

## 6. The real run

Before it: a backup of the application's database that the owner can restore, the old application stopped or closed to writes (or a second run planned for what changes afterwards), and the same mapping as the last trial. Say what the run will write (the counts of the last trial), then ask for the yes. Keep a copy of the load key outside the repository: without it the next run does not know the records it made. Then `run` and `check`.

## 7. Second run

Run it again as the old system changes, before the close: new rows are added and changed ones updated where a module allows it; invoices and payments are never changed, and a changed old row is listed. A record a person changed in the application is kept and listed. Show what was listed.

## 8. Close

When `check` passed after the last run and the accountant has confirmed (next section), ask for the yes and run `close`. After it a run needs `--reopen`.

## 9. What the accountant confirms

Give the accountant the report (`load/report/report.html`, personal data) and these points, in the owner's language, only those that apply to this load:

- The old and the new totals agree by seller, year and currency; each accepted difference has its reason.
- Which rows were not loaded, and what is done with each.
- An old invoice shows the names, addresses and tax numbers exactly as the old system printed them; where the old system did not keep them, today's data is shown and the invoice is marked.
- Every old payment is kept with its own date and amount; where the old system only said "paid", one payment of the open amount is written on the paid date (or on the due date when no date is known) and marked.
- A loaded invoice with no payment in the old data shows as unpaid, or overdue by its date, because the old system records payments; an invoice the old system says nothing about has no payment state and is marked.
- Money that was given back is loaded as a refund of a payment of the invoice; a negative row with no such payment is not loaded and is listed, and the owner decides whether it is recorded by hand or left in the old system's records.

Then `close`, with the owner's yes.
