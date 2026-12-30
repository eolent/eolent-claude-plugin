---
name: design-app
description: Help a person work out a new application before any code - an interview about their work that ends in requirements (PRD) and a data design (ERD) per module, the add-ons that already cover a part, what Eolent cannot do, and a small first version. Use when the user has an idea or a need for an application and no written requirements, asks how to write a PRD or an ERD for it, or wants to plan an Eolent application. Needs no installed SDK, Docker or existing application.
---

# Design a new application

The result is a **design folder** in the format of [design-format.md](design-format.md), from which `start` and `add-module` build. This skill creates no application and installs nothing.

**Tried only in interviews with a scripted owner, not yet with a person.** Say so if the user asks how well it works.

## How to talk

The user knows their work and may not know software.

- **Ask one question in a message**, and wait. Give a suggested answer when you have a sensible one, and a few words on why it matters when that is not plain.
- **Ask about the work, not about the data.** "Tell me about the last one you handled", never "which entities do you need?". Use the user's own words for things, and their language. Do not say entity, field, module, PRD, ERD, tenant, table or API to them unless they said it first.
- **"I don't know" is an answer.** Write it into `questions.md` and go on. Never fill it with a guess.
- **Keep what was said and what you assumed apart**: `(From: case 1)`, `(From: answer)`, `(From: assumed)`. When you are not sure that the user said it, it is assumed. So is every detail that you add to what they said: "from Monday to Friday" does not say whether Friday counts.
- **No real data of people.** When the user has a spreadsheet or a form, ask for the names of its columns and one made-up row. Say why. Do not ask for the file.
- **Do not hurry to the document.** Thirty questions are normal for a small application and fifty for a larger one. Say so at the start, say now and then how far you are, and that the user may stop at any time.
- **Write the files after each step**, so an interrupted interview goes on from them. When a design folder exists, read it first and continue; ask only about what is missing or changes.

## 1. The purpose

Ask what goes wrong today and for whom, what they use now, and how they would notice that the application works. If the answers stay vague, stay here: without a purpose, nothing later can be left out.

Then agree on the name (one PascalCase word) and on the place of the folder, `<app>-design/`, next to where the application will be.

## 2. Three questions before the design

Who else uses this data? In how many systems or databases is it today? Which other systems must learn when something changes?

- An existing application **with a database whose data must be taken over** is a rebuild: tell the user about the `rebuild-from-description` skill and stop here.
- A spreadsheet, a form or paper is not such an application: go on, and note who else uses it.
- Each system that must send or learn something is a need for step 6.

## 3. The cases

Ask for three real cases, one at a time: **the last one** they handled from beginning to end, **one that went wrong**, and **a rare one**. For each, follow the thread with single questions until you know who did what, when, what was written down, what was decided and by what rule, who was told, and how it ended. Then ask what was left out: "What do people do when the application is not there?" and "What happens when somebody leaves, is ill, or changes their mind?"

Do not stop at the first case because it looks complete. Exceptions come out only when you ask for them.

When the user has no third case, write that into `## Cases` and go on.

**Then the trouble itself.** Take what goes wrong today, from step 1, and ask how it should go with the application, one step at a time: who notices, who is told and how quickly, who may act, who decides when two people want the same, and what happens when nobody does. This is what the user came for, so it must not be the part you filled in yourself.

**Then the subjects that people forget to mention.** Go through all nine, one question each, in the words of the user's own work. Leave a question out only when the user has already answered it. "Does not apply" and "I don't know" are answers too.

| Subject | What to find out |
|---|---|
| Written down | everything they note today about each thing, person or request; which of the lists they extend themselves |
| Limits | the longest, the most, the latest, the smallest; whether it may start in the past, or happen earlier or later than planned; in which country's time "today" is read, when people work in more than one; whether an exception is possible and who allows it |
| Refusing | whether a reason is needed, who sees it, and whether the request, or a later wish such as an extension, can be changed and sent again |
| Changing one's mind | what happens when it is cancelled or changed after the yes, and what is given back; when a standing arrangement (a regular slot, a weekly time) changes or ends, what happens to what was already planned from it, and who is told |
| Silence | what happens when somebody does not act or is late: who is told, after how long, and in which language; when several people do the same job, whether all of them get the message |
| Only some | people or things with a rule of their own: a licence, a role, something not everybody may use |
| Money | prices, currencies, tax, budgets, and what happens to what is left at the turn of the year; "does not apply" when there is none |
| Lists and numbers | what they look up every week, and what they must report at the end of a month or a year, and in which form |
| The end | things no longer used, people who leave or change department in the middle, and, always as a question of its own, how long old records must or may be kept |

Write the answers into the table `## Asked` of `README.md`. The check fails when a subject is missing.

## 4. Who may do what

From the cases, list the people who act and name their roles. For each action: who may do it, who may only see it, and whether people see all records or only some (their own, their department's). Ask the same about the people the records are about, also when they only ask for something or are only written down: what they see of their own, what of others, and what nobody but the user may know. Ask who does it when that person is away. Ask whether one organisation or several will use the application, and how people sign in at their company.

## 5. What exists already

Compare the needs with the add-ons, before you design anything of your own: the hub's catalogue (https://github.com/eolent/eolent/blob/main/modules/catalog.json), then the PRD of each candidate (`contract.prd` of its entry). The test is the one in the `add-module` skill, section 1b.

Go through the needs one by one: an add-on for the subject does not cover every need of the subject, and its PRD says what it leaves out. Tell the user, in their words, which add-on covers which of their needs and which it does not, and whether it exists for .NET, Kotlin and the web (`implementations`). Using one is their decision. An add-on that would bring far more than the need may be the wrong choice: say that too.

## 6. What Eolent does not cover

Go through every need that is left and that is more than keeping, showing, changing and permitting records: files, e-mails and reminders, background work, imports and exports, connections to other systems, records that only some people see, maps, live data, working without a connection, phones. For each, find the hub's document that covers it (https://github.com/eolent/eolent/tree/main/docs and `/spec`) and read it. When you cannot read the hub, say so, and write the need as not checked.

The hub describes contracts. For what a **screen** does (searching, filtering, downloading a list as an Excel file, importing one), read the changelog of the web packages as well (https://github.com/eolent/eolent-react/blob/main/packages/shell/CHANGELOG.md) before you call it a gap.

- Covered: note the document, for yourself and for the builder.
- Not covered, or only partly: an item of `gaps.md`, with the document you read and what you propose instead.
- **When a gap is the heart of the application, say plainly that Eolent is not the right choice for it today**, and why. Do not design around it, and build nothing in its place: no demonstration, no prototype. Before you say it, ask the few questions that show that it is the heart ("Would it still help you without the map?"). Then offer two things: a one-page list of what they need, in their own words and with their numbers, to take to a supplier; and what is left as a smaller application, which you design only on the user's yes. For the list, go on with steps 1 to 4 as for any application, one question at a time: a supplier needs the numbers, the rules and the exceptions, and a list of three wishes helps nobody. Write it to `needs.md` in the folder, with what the user does not know and with what can wait; the other files and the check are not needed then.

Never say that Eolent can do something because it seems likely.

## 7. The map and the first version

Skip this step for a small application (one module, up to three entities); go to step 8.

Show one short page: the parts of the application (its modules), what each is for, which needs which, and what comes first. Propose a **first version that is useful alone**: at most three modules of their own and about eight entities. For each wish outside it, ask "what happens if this comes a month later?", and move it to *Later* when the answer is "nothing much". The user may overrule the limits.

Get a yes to this page before you write the requirements.

## 8. The requirements and the data, one module at a time

For each module of the first version, in the build order:

1. Write `prd/<Module>.md`: about 5 to 20 requirements, each one testable.
2. Write `erd/<Module>.md`: only the fields that a requirement needs. Ask in plain words what the `add-module` skill, section 2, asks: whether a list is fixed or managed by the users ("Will you add new kinds yourselves?"), and whether a record can be deleted and brought back.
3. **Read it back as a story**, not as a document: "Eva asks for the camera from Monday to Friday. You get a message and approve it ...". Say every number, limit and rule in it. Then list, in plain words, **everything you assumed**, and ask about it, at most five in one message: a long list gets one yes for everything.
4. Correct, and get a yes. An assumption the user confirmed becomes `assumed, confirmed`; one they did not confirm is a question or goes away.

## 9. Check and hand over

Run `node <this skill's folder>/check-design.mjs <design folder>` (Node.js 18 or later, no packages; it reads the folder and changes nothing), show the command first, and fix what it reports. A fix that needs a fact comes from the user, never from a guess. Its warnings are for the user to decide. Without Node.js, go through the parts of the format marked **(checked)** yourself and say that the script did not run.

Read the files once more before you hand them over: notes to yourself ("not asked yet", "draft", "to check") are done, or are questions in `questions.md`.

Then tell the user:

- what is in the folder, and which file to show to whom (`README.md` for a manager; all of it for IT);
- the open questions and who could answer them;
- the gaps;
- that the check covers shape and completeness, not whether the design is right: that is their yes in step 8;
- how to go on: answer the questions, then run the check with `--for-build`; then, in an empty folder, "Create the application of the design in `<path>`" (`start`), and "Add the module `<Module>` from the design" (`add-module`), in the build order. The builder copies `prd/<Module>.md` and `erd/<Module>.md` into the application's `docs/prd/` and `docs/erd/`.
