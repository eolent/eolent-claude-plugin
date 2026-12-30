# The design format (version 1)

The contract between the design of a **new** application (written by the `design-app` skill, or by hand) and the skills that build it. An application that replaces an existing one and takes over its database has the [description format](../rebuild-from-description/description-format.md) instead.

The parts marked **(checked)** are checked by `check-design.mjs`; the rest is for people. The parts of a PRD and an ERD are the hub's: its [module author guide](https://github.com/eolent/eolent/blob/main/docs/module-author-guide.md), section 1. This format adds where each statement comes from, so that a reader sees what a person said and what was only assumed.

A design never holds a password, a key, or real data of people. Examples are invented.

## The files

| File | What it holds |
|---|---|
| `README.md` | The application on one page: purpose, cases, roles, add-ons, modules, build order, what comes later |
| `prd/<Module>.md` | The requirements of one module, for every module of the first version **(checked)** |
| `erd/<Module>.md` | Its data design, likewise **(checked)** |
| `gaps.md` | What the user needs and Eolent does not cover |
| `questions.md` | The open questions, with the user's answers |
| `needs.md` | Only when Eolent is not the right choice: what the user needs, to take to a supplier. The other files are then not written, and the check is not run |

The folder is `<app>-design/`, next to the application's folder and not in it: an application is created in a folder without files of one's own.

Names: a **module** and an **entity** are one PascalCase word each. A **requirement id** is the module's letter and a number (`L1`).

## `README.md`

The first line is `Design format: 1` **(checked)**. Then:

1. `## The application` **(checked)**: these three lines, then what goes wrong today, for whom, and what would make the application a success.

   ```text
   Name: Lending
   Organisations: one
   Sign-in: the company account
   ```

   *Organisations* is `one` or `several`: whether more than one organisation (customer, company) will use the same installation.
2. `## Cases` **(checked)**: the real cases the user told, numbered from 1, one or two lines each, without names of real people (`1. The last loan: a camera for a week, returned two days late.`).
3. `## Asked` **(checked)**: a table `| Subject | Answer |` with one row for each of these nine subjects: Written down, Limits, Refusing, Changing one's mind, Silence, Only some, Money, Lists and numbers, The end. *Answer* is what the user said in a few words, `does not apply` with the reason, or the question that is open (`Q2`).
4. `## Roles`: who uses the application and what each may do, in one table.
5. `## Add-ons` **(checked)**: one table with the columns `| Add-on | Covers | Does not cover |`, the add-on's name as one PascalCase word (`Approvals`), or the line `- none`.
6. `## Modules` **(checked)**: the application's own modules, in one table:

   | Module | Letter | Needs | First version | What it is for |
   |---|---|---|---|---|
   | Lending | L | - | yes | who has which thing and until when |

   *Letter*: one to three capital letters, unique. *Needs*: modules and add-ons it needs, comma-separated, or `-`. *First version*: `yes` or `later`; a module of the first version needs no later one.
7. `## Build order` **(checked)**: a numbered list of the modules of the first version, none before one it needs.
8. `## Later`: what was asked for and is not in the first version, one line each.

## `prd/<Module>.md`

- **Purpose**, in two or three sentences.
- `## Requirements` **(checked)**: each a list item with its id in bold, testable, and at its end where it comes from:

  ```text
  - **L1.** One thing cannot be lent to two people for the same days. (From: case 2)
  - **L2.** A person sees only their own loans. (From: answer)
  - **L3.** A list shows 25 rows at a time. (From: assumed)
  ```

  *From* is `case <n>` (a case of `README.md`), `answer` (the user said it when asked), several of these comma-separated, or `assumed` (nobody said it). When the user confirms an assumption, it becomes `assumed, confirmed`.
- `## Statuses`, when a record has them: a `### <Entity>` heading, one table `| From | To | Who | What happens |` **(checked)**, and the line `Final: Returned, Refused` with the statuses that nothing leaves.
- `## Permissions`: per action, which roles may do it, and which records each role sees.
- `## Calculations`, when there are any: each with a worked example.
- `## Messages`: which e-mail or notice goes to whom, and when.
- `## Out of scope`.

## `erd/<Module>.md`

One `### <Entity>` heading per entity. Under each, three lines **(checked)** and one table **(checked)**:

```text
### Loan

One record is: one thing in the hands of one person, from a day to a day.
Example: camera ZK-0042, Eva Example, from 3 to 10 March, returned on 12 March, fine.
Delete: undoable
```

*Delete* is `undoable` (the default), `for good` or `never`, and may be followed by the reason in brackets.

| Field | Type | Required | Why |
|---|---|---|---|
| thing | reference to Thing | yes | L1 |
| from | date | yes | L1 |
| note | text, 500 | no | assumed |

- *Type* is a business type: text with its length, whole number, decimal with its precision, amount of money with its currency, date, moment, yes/no, one of a fixed list (`one of Fine, Worn, Damaged`), a secret, or a reference: `reference to <Entity>`, `reference to <Entity> of <Add-on>` or `reference to a user`. An entity of another module is referred to only when that module is in *Needs*.
- A reference to the **same** entity needs one line under the table **(checked)** that says how the chain behaves: whether it may be empty, whether it may go in a circle, and what happens to the others when one is deleted. `Room to Room: empty for a room of its own; never in a circle; a room with parts cannot be deleted.` The check sees that the line is there and not empty; whether it says all three things is for the reader.
- *Why* is the ids of the requirements that need the field, comma-separated, or `assumed` (`assumed, confirmed` after the user's yes). A field that no requirement needs and nobody confirmed does not belong in the design.
- Files on a record are not fields: write `Files: ...` under the table with who may add and open them.

After the table: what must be unique, and the rules between records ("no two loans of one thing overlap").

## `gaps.md`

One list item per need that Eolent does not cover, or not fully: the need, where it comes from, the document that was read (a link), and what is proposed instead. `- none` when there is none **(checked: at least one list item)**.

## `questions.md`

One `### Q<n>` heading per question **(checked)**, numbered from 1 without gaps, with the question and why it matters under it. The answer is a line starting with `**Answer:**` **(checked before the build)**. A design with no questions has the line `No questions.`
