# The sample format (version 1)

A **sample** is a small extract of an existing application's data: a few rows of every table a module takes over, **closed** under the references the description names, so the rebuilt application can show real-looking data early. It is written by the `export-sample` skill, checked by its `check-sample.mjs`, and read by `rebuild-from-description` (its optional "load the sample" step). It belongs to one description folder in the [description format](../rebuild-from-description/description-format.md) and is read together with it: the description says which tables, columns, keys, references, tenancy paths and data classes exist; the sample holds rows.

A sample is not the migration. It is loaded only into a development or demo installation, never into the one that will receive the real data.

## The folder

One folder, in a place outside every git working tree (default name `<description folder name>-sample`), holding `manifest.json` and one `<table>.json` per sampled table, named exactly after the source table (`shop_order.json`). Nothing else.

## `<table>.json`

A JSON array of rows. Each row is an object whose keys are column names of that table in the description's inventory, and whose values are:

- JSON strings, numbers, booleans or `null`;
- dates and moments as ISO 8601 strings (`2026-12-02`, `2026-12-02T10:15:00Z`);
- decimal numbers (money, quantities with a fraction) as **strings** (`"1250.50"`), so no JSON parser rounds them;
- key and reference values exactly as in the source, so references resolve and the load can give each row its legacy identifier; masking never touches them.

A row leaves out every column classified `secret`. A column classified `personal` holds a placeholder unless the owner chose to keep real values (`manifest.json`, `personal`). A nullable reference the export cut is `null`.

## `manifest.json`

```json
{
  "format": 1,
  "source": "shop",
  "taken": "2026-12-02T10:15:00Z",
  "from": "database",
  "seedsPerTable": 5,
  "budget": { "perTable": 50, "total": 1000 },
  "personal": "masked",
  "tables": {
    "shop_order": { "rows": 7, "seeds": 5, "referenced": 2, "join": 0 },
    "shop_comment": { "rows": 0, "reason": "the source table is empty" }
  },
  "cut": [{ "table": "shop_order", "column": "created_by_id", "rows": 3, "reason": "refers to a table no module takes" }],
  "dropped": [{ "table": "shop_orderline", "rows": 1, "reason": "its order is over the budget" }]
}
```

- `format`: `1`. `source`: the description's short name (its `Source:` line). `taken`: when. `from`: `database` or `application` (read through the running application in a browser).
- `seedsPerTable`: the seeds asked for per table. `budget`: the rows allowed per table and in all. `personal`: `masked` (the default) or `kept` (the owner chose real values, for their own development installation).
- `tables`: one entry per table of a module, in any order. `rows` is the number of rows in its file; `seeds`, `referenced` and `join` say why they are there (seeded, pulled in by a reference, taken as a join row). A table with no rows has no file and a `reason`.
- `cut`: references set to `null`, per table and column, with the number of rows and the reason. `dropped`: rows left out because a required or tenant-deciding reference was over the budget, with the reason.

The manifest records what the export did. The check does not trust it for the rules below: it reads them from the description.

## What `check-sample.mjs` checks

`node check-sample.mjs <description folder> <sample folder>` (Node 18 or later, no packages, reads only; its messages never print a value from the sample) first checks the description (the `validate-description` checks, without "for a build") and then:

- the sample folder is outside every git working tree; it holds `manifest.json` and `<table>.json` files only;
- `manifest.json` has the fields above; `source` is the description's; every table of a module has an entry, and its `rows` matches its file;
- every file is a table of a module (never a table no module takes) and an array of objects whose keys are columns of that table;
- every column of a sampled table is classified in the description (`secret`, `personal` or `plain`); no `secret` column is in a file; a column whose inventory type is a decimal (`numeric`, `decimal`, `money`) holds a string of digits, and a date or time column an ISO 8601 string;
- the legacy key (the ERD's `Legacy key:` of the table's entity) is present and unique in every row;
- **closed**: every non-null value of a column with a reference to a table of a module exists in that column of the target table's file; a reference to a table no module takes is not followed (the load handles it as the description's `cross-cutting.md` says, for example users who move to the identity provider); every generic reference resolves through its type value to a row of its target table (a target table whose legacy key has more than one column cannot be checked this way and fails: give such a table a single-column key in the description, or leave generic references to it out of the sample);
- no table has more rows than `budget.perTable`, and all together no more than `budget.total`;
- in a masked sample, every text value of a `personal` column has a placeholder's shape (`Person 17`, `T17`, `p17@example.invalid`, `+000 000 017`): a guard rail, not proof that no real value slipped through;
- every column the inventory marks `Null: no` has a value in every row (a `secret` column is left out instead);
- the row's tenant is decided: of its columns that refer to the next table on its tenancy path (`data/tenancy.md`), at least one is non-null.
