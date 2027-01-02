---
name: validate-description
description: Check that a description folder of an existing application follows the plugin's description format and is complete (every table in a module or set aside, every table's tenancy, unique requirement ids each with its Enforced by row, every ERD field's source, the build order, answered questions; in format 2 also the expected sums, the load order and the tenants). Use when a describer finishes a description, before the owner reviews it, and before rebuild-from-description builds from it.
---

# Validate a description

A description folder is the hand-off between a describer of an existing application and the `rebuild-from-description` skill. Its format is [description-format.md](../rebuild-from-description/description-format.md); this skill checks the parts the format marks **(checked)**, with a script that reads the folder and changes nothing. It works in any folder and needs no Eolent application and no backend.

## 1. Run the check

Ask for the description folder if the user gave none. The script is `check-description.mjs` in this skill's folder (it checks formats 1 and 2, by the first line of `README.md`); it needs Node.js 18 or later (`node --version`) and nothing else. Show the command, then run it:

- for a describer, before the owner reviews the description: `node <this skill's folder>/check-description.mjs <description folder>`;
- before a build (`rebuild-from-description` step 1), when every question must be answered: add `--for-build`.

It exits 0 with a one-line summary when nothing is wrong, and 1 with one line per problem (`file:line: what is wrong`).

## 2. Report

Give the user every problem, grouped by file, each with what the format asks for (quote the part of [description-format.md](../rebuild-from-description/description-format.md)). Do not stop at the first one.

- **A describer** (the user wrote the description, or asked you to) fixes the problems in the description and runs the check again until it passes. Fix only what the problem names; a fix that needs a fact from the source (a table's tenant, a requirement's place in the code) comes from the source, never from a guess. A fact the describer cannot find is a question in `questions.md`.
- **A builder** does not fix the description: report and stop until the owner fixes it.

## 3. What the check does not cover

Say this when it passes: the script checks shape and completeness, not truth. Whether a requirement is right, a calculation correct, a tenant rule sound or a secret absent is the owner's review. Two things are worth a look by hand every time: that no value of a secret and no row of real data is in the folder (the format's "What a description never holds"), and that every table of the source database is in the inventory (the script can only compare the files with each other).
