---
name: import-spreadsheet
description: Give the records of an Eolent entity an Excel import (eolent import add) and take a person through loading their spreadsheet into it. Use when the user wants to upload, import or bring in records from Excel or CSV into an Eolent application. To move a whole old application with its history and links, this is not the skill.
---

# Import records from a spreadsheet

An entity with an import has a button on its list, _Import from Excel_: the person picks a file, the application checks every row, and creates all of them or none. The contract is the hub's [`spec/import.md`](https://github.com/eolent/eolent/blob/main/spec/import.md).

**This needs an Eolent release after `0.2.0-alpha.20`**: its command line, packages and `@eolent/web`. Look at the application's version first; with an older one, say so and stop.

## The stack

The application's stack is the `stack` of its `eolent.json` (without that file, `<Name>.slnx` means .NET). Read [dotnet.md](dotnet.md) or [kotlin.md](kotlin.md) and use it wherever this file says "the stack file".

## Rules that hold in every step

- **The person's file holds their data.** Do not open it unless they ask you to look or to prepare it; then work on a copy outside the repository, say column names and counts, not rows, and never commit it.
- **The person presses the import button.** You do not send their rows to the API yourself, and you do not write to the database. A demonstration uses rows you made up.

## 1. Does the entity have an import?

Look for `"import": true` in the entity's definition (`entities/<Entity>.json` of its module). A new entity made with screens and a create has one. If not, run the stack file's section "Add the import", then "Check". An entity with no create, a required secret, or a create that calls another service gets no import: say why.

Say which columns the file may have: the fields of the create form. Which field tells records apart (the definition's `importKey`)? **Without a key, the same file sent twice makes every record twice**; with one, a row whose key exists is skipped and nothing is changed. If the records have a natural key (a number, a code) and the entity has none, raise it now, before data is loaded.

## 2. Who may import

The person needs `<Module>.<Plural>.Import` **and** `<Module>.<Plural>.Create`. Without both, the button is not there. Say which role gets them; follow the `tenants-and-access` skill.

## 3. The file

Tell the person, in their words:

- **Excel `.xlsx` only.** A `.csv`, `.xls` or `.ods` is not read, and the window says to save it as an Excel workbook: open it in the spreadsheet program and save it as `.xlsx`. After opening a CSV, they should look at the columns: a program may drop the leading zeros of codes and postcodes, read `1.3.2026` as text or `3/4` as a date, and lose accents when the encoding is guessed wrong.
- **Start from _Download template_** in the import window: it has the right column names and text columns formatted as text, so a code like `00123` keeps its zeros. Column names must match; a column the import does not know stops the whole file, so delete extra columns (totals, notes of their own).
- Only the **first sheet** is read. The first row that is not empty is the header. Empty rows are skipped; row numbers in errors are the sheet's own.
- **Numbers and dates** are safest as real number and date cells: those are read the same in every language. Typed as text, they are read in **the language the person's screens are in**. With Czech screens `42,50`, `1 200` and `1. 3. 2026` are read, `1.234,00` is refused, and `3/4/2026` is 3 April. With English screens write `12.50` and `2026-03-04`; `42,50`, `1. 3. 2026` and `3/4/2026` are refused.
- A yes/no is the word of the screens' language (Czech: `ano`, `ne`; `yes` is refused there) or `true`/`false`. A choice is one of the values the error list names; capitals do not matter.
- A **linked record** (a supplier, a department) is written by its code or name; capitals and spaces around it do not matter. It must exist already: nothing is created for it, so import the linked records first.
- A key that appears **twice in the file** stops the file: each of the rows is listed, with the numbers of the rows that hold the same code, and the person decides which one stays. A key that is **already in the application** only skips that row, so changed values in it are not written.
- At most 5,000 rows (the operator's setting).

## 4. Check, correct, import

Start the application (the `start` skill's run section) and let the person import: _Import from Excel_, pick the file, read the check. Every wrong row is listed with its row, column, value and reason (for a number or a date, the form expected, with an example), and the list can be downloaded; they correct the file and pick it again. Nothing is created until the check is clean and they press the button with the count. Then look at the list and a record with them: accents, dates, amounts.

## 5. What it cannot do

Updating records that exist; more than one sheet; files attached to records; secrets; history. A spreadsheet with several tables is several imports, the linked ones first. For moving a whole old application, say it is another task.

## Hand over

Say what was added, who may import, the key that stops doubles, and that the import creates and never changes.
