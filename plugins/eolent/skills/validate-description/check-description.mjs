#!/usr/bin/env node
// Checks a description folder against the parts of the description format marked "(checked)"
// (../rebuild-from-description/description-format.md). No dependencies: Node 18 or later. Reads the folder only;
// writes nothing and sends nothing.
//
// node check-description.mjs <description folder>               the describer's check: questions may be unanswered
// node check-description.mjs <description folder> --for-build   the builder's check: every question has an answer
//
// Exit codes: 0 no problems, 1 problems (listed as "file:line: message"), 2 wrong use.
import { existsSync, statSync } from 'node:fs';
import { checkDescription } from './description.mjs';

const args = process.argv.slice(2);
const forBuild = args.includes('--for-build');
const positional = args.filter((a) => !a.startsWith('--'));
if (positional.length !== 1 || args.some((a) => a.startsWith('--') && a !== '--for-build')) {
  console.error('Use: node check-description.mjs <description folder> [--for-build]');
  process.exit(2);
}
const root = positional[0];
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`Not a folder: ${root}`);
  process.exit(2);
}

const { problems, model } = checkDescription(root, { forBuild });
if (problems.length > 0) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: ${model.modules.size} module(s), ${model.tables.size} table(s)${forBuild ? ', every question answered' : ''}.`);
