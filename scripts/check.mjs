#!/usr/bin/env node
// The checks of this repository (CI runs them; see AGENTS.md). No dependencies: Node 22 or later.
// node scripts/check.mjs            all checks
// node scripts/check.mjs --offline  without the network checks (nuget.org, the plugin's links)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const offline = process.argv.includes('--offline');
const problems = [];
const fail = (message) => problems.push(message);
const rel = (path) => relative(root, path);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`${rel(path)}: not valid JSON (${error.message})`);
    return {};
  }
}

const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isHttps = (value) => isText(value) && /^https:\/\/[^\s]+$/.test(value);
const semver = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// 1. The marketplace.
const marketplacePath = join(root, '.claude-plugin', 'marketplace.json');
const marketplace = readJson(marketplacePath);
if (marketplace.name !== 'eolent') fail(`${rel(marketplacePath)}: name must be "eolent"`);
if (!isText(marketplace.description)) fail(`${rel(marketplacePath)}: description is missing`);
if (!isText(marketplace.owner?.name)) fail(`${rel(marketplacePath)}: owner.name is missing`);
if (!Array.isArray(marketplace.plugins) || marketplace.plugins.length === 0) fail(`${rel(marketplacePath)}: plugins must list at least one plugin`);

const plugins = [];
for (const entry of marketplace.plugins ?? []) {
  if (!kebab.test(entry.name ?? '')) fail(`${rel(marketplacePath)}: plugin name "${entry.name}" is not kebab-case`);
  if (!isText(entry.description)) fail(`${rel(marketplacePath)}: plugin "${entry.name}" has no description`);
  if (typeof entry.source !== 'string' || !entry.source.startsWith('./')) {
    fail(`${rel(marketplacePath)}: plugin "${entry.name}" must have a relative source ("./plugins/<name>")`);
    continue;
  }
  const folder = join(root, entry.source);
  if (!existsSync(join(folder, '.claude-plugin', 'plugin.json'))) {
    fail(`${rel(marketplacePath)}: plugin "${entry.name}": ${entry.source}/.claude-plugin/plugin.json does not exist`);
    continue;
  }
  plugins.push({ entry, folder });
}

// 2. Each plugin: manifest, skills, pins.
const packages = ['Eolent.Cli', 'Eolent.Templates'];
const expectedSkills = ['add-attachments', 'add-integration', 'add-module', 'checks', 'deploy', 'design-app', 'export-sample', 'import-spreadsheet', 'rebuild-from-description', 'start', 'tenants-and-access', 'validate-description'];
// Skills that run no backend's commands, so have no stack file.
const stacklessSkills = ['design-app', 'export-sample', 'validate-description'];
// Reference files a skill may have next to its stack files (not a stack file; SKILL.md links it, and its pins are checked).
const referenceFiles = { 'design-app': ['design-format.md'], 'rebuild-from-description': ['description-format.md'], 'export-sample': ['sample-format.md'] };
const network = [];

for (const { entry, folder } of plugins) {
  const manifestPath = join(folder, '.claude-plugin', 'plugin.json');
  const manifest = readJson(manifestPath);
  const where = rel(manifestPath);
  if (manifest.name !== entry.name) fail(`${where}: name "${manifest.name}" differs from the marketplace entry "${entry.name}"`);
  if (!semver.test(manifest.version ?? '')) fail(`${where}: version "${manifest.version}" is not a SemVer version`);
  for (const key of ['displayName', 'description']) if (!isText(manifest[key])) fail(`${where}: ${key} is missing`);
  if (!isText(manifest.author?.name)) fail(`${where}: author.name is missing`);
  if (manifest.license !== 'Apache-2.0') fail(`${where}: license must be Apache-2.0`);
  for (const key of ['homepage', 'repository', 'documentationUrl']) if (!isHttps(manifest[key])) fail(`${where}: ${key} must be an https URL`);
  if (!isText(manifest.icon) || !existsSync(join(folder, manifest.icon))) fail(`${where}: icon "${manifest.icon}" does not exist`);
  if (existsSync(join(folder, '.mcp.json')) || manifest.mcpServers !== undefined) {
    fail(`${rel(folder)}: the plugin declares an MCP server; the Eolent server comes from each application's own .mcp.json, pinned to that application's version`);
  }

  // Skills: the folders of expectedSkills, each with frontmatter name = folder and a description.
  const skillsDir = join(folder, 'skills');
  const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((name) => statSync(join(skillsDir, name)).isDirectory()).sort() : [];
  if (JSON.stringify(skills) !== JSON.stringify(expectedSkills)) {
    fail(`${rel(skillsDir)}: expected the skills ${expectedSkills.join(', ')}, found ${skills.join(', ') || 'none'}`);
  }
  const texts = [];
  for (const skill of skills) {
    const path = join(skillsDir, skill, 'SKILL.md');
    if (!existsSync(path)) {
      fail(`${rel(join(skillsDir, skill))}: SKILL.md is missing`);
      continue;
    }
    const text = readFileSync(path, 'utf8');
    texts.push({ path, text });
    // Stack files: the commands of one backend, next to SKILL.md (dotnet.md now; kotlin.md once eolent-kotlin has a generator).
    // Every skill has the .NET one, SKILL.md links each one it has, and their pins are checked like the skills'.
    const references = referenceFiles[skill] ?? [];
    for (const name of references) {
      const referencePath = join(skillsDir, skill, name);
      if (!existsSync(referencePath)) {
        fail(`${rel(referencePath)}: the reference file is missing`);
        continue;
      }
      if (!text.includes(`](${name})`)) fail(`${rel(path)}: does not link its reference file ${name}`);
      texts.push({ path: referencePath, text: readFileSync(referencePath, 'utf8') });
    }
    const stackFiles = readdirSync(join(skillsDir, skill)).filter((name) => name !== 'SKILL.md' && name.endsWith('.md') && !references.includes(name)).sort();
    if (stacklessSkills.includes(skill)) {
      if (stackFiles.length > 0) fail(`${rel(join(skillsDir, skill))}: a skill with no backend commands has no stack file`);
    } else if (!stackFiles.includes('dotnet.md')) fail(`${rel(join(skillsDir, skill))}: the stack file dotnet.md is missing`);
    for (const name of stackFiles) {
      if (!['dotnet.md', 'kotlin.md'].includes(name)) fail(`${rel(join(skillsDir, skill, name))}: a stack file is dotnet.md or kotlin.md`);
      if (!text.includes(`](${name})`)) fail(`${rel(path)}: does not link its stack file ${name}`);
      if (name === 'kotlin.md' && /no stack file in this plugin version/.test(text)) fail(`${rel(path)}: has kotlin.md but still says Kotlin has no stack file`);
      const stackText = readFileSync(join(skillsDir, skill, name), 'utf8');
      texts.push({ path: join(skillsDir, skill, name), text: stackText });
      // Every section SKILL.md names ("the stack file's section \"X\"") is a "## X" heading of each stack file.
      for (const [, section] of text.matchAll(/stack file's section "([^"]+)"/gi)) {
        if (!new RegExp(`^## ${section.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm').test(stackText)) fail(`${rel(join(skillsDir, skill, name))}: SKILL.md names the section "${section}", which this stack file has no "## ${section}" heading for`);
      }
    }

    const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
    if (!front) {
      fail(`${rel(path)}: no frontmatter (--- name, description ---) at the top`);
      continue;
    }
    const fields = Object.fromEntries(front[1].split('\n').map((line) => /^([a-z-]+):\s*(.*)$/.exec(line)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
    if (fields.name !== skill) fail(`${rel(path)}: frontmatter name "${fields.name}" must be the folder name "${skill}"`);
    if (!isText(fields.description) || fields.description.length < 40) fail(`${rel(path)}: frontmatter description is missing or shorter than 40 characters`);
    if (fields.description?.length > 1024) fail(`${rel(path)}: frontmatter description is longer than 1024 characters`);
  }

  // Pins: every Eolent.Cli@ / Eolent.Templates@ / eolent-dotnet tag in the skills and the README is the plugin's version.
  const readmePath = join(folder, 'README.md');
  const readme = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : '';
  if (!readme) fail(`${rel(folder)}: README.md is missing`);
  if (readme.split(/\s+/).length < 40) fail(`${rel(readmePath)}: the directory requires a README of at least 40 words`);
  if (!/^## What it runs, downloads and sends$/m.test(readme)) fail(`${rel(readmePath)}: the section "## What it runs, downloads and sends" is missing`);
  texts.push({ path: readmePath, text: readme });
  const version = manifest.version;
  const pinPatterns = [
    [/Eolent\.(?:Cli|Templates)@([0-9A-Za-z.-]+)/g, 'package pin'],
    [/eolent-dotnet\/(?:blob|tree)\/v([0-9A-Za-z.-]+?)\//g, 'eolent-dotnet link'],
    [/--branch v([0-9A-Za-z.-]+)/g, 'eolent-dotnet clone'],
    // A version never ends with a dot, so a link at the end of a sentence keeps its full stop out of the match.
    [/eolent-kotlin\/(?:blob|tree)\/v([0-9A-Za-z.-]*[0-9A-Za-z])/g, 'eolent-kotlin link'],
    [/@eolent\/web@([0-9A-Za-z.-]+)/g, 'web tooling pin'],
  ];
  let pins = 0;
  for (const { path, text } of texts) {
    for (const [pattern, what] of pinPatterns) {
      for (const match of text.matchAll(pattern)) {
        pins += 1;
        if (match[1] !== version) fail(`${rel(path)}: ${what} "${match[0]}" is not the plugin version ${version}`);
      }
    }
  }
  if (pins === 0) fail(`${rel(folder)}: no pinned Eolent version found in the skills or the README`);
  if (!texts.some(({ text }) => text.includes(`Eolent.Cli@${version}`))) fail(`${rel(folder)}: no skill or README names Eolent.Cli@${version}`);

  // The hash table of the README: one row per package at the plugin version.
  const hashes = {};
  for (const name of packages) {
    const row = new RegExp('^\\| `' + name.replace('.', '\\.') + '` `([^`]+)` \\| `([A-Za-z0-9+/=]{88})` \\|$', 'm').exec(readme);
    if (!row) {
      fail(`${rel(readmePath)}: the hash table has no row for ${name}`);
      continue;
    }
    if (row[1] !== version) fail(`${rel(readmePath)}: the hash row of ${name} is for ${row[1]}, not ${version}`);
    hashes[name] = row[2];
  }

  // The Kotlin launcher: present when a skill has a kotlin.md, pinned to the plugin version, its SHA-256 the README's row.
  const launcherPath = join(folder, 'launcher', 'Eolent.java');
  const hasKotlin = existsSync(skillsDir) && readdirSync(skillsDir).some((skill) => existsSync(join(skillsDir, skill, 'kotlin.md')));
  let launcher = null;
  if (hasKotlin && !existsSync(launcherPath)) fail(`${rel(folder)}: the Kotlin stack files need launcher/Eolent.java`);
  if (existsSync(launcherPath)) {
    const source = readFileSync(launcherPath, 'utf8');
    const pinned = /private static final String VERSION = "([^"]*)";/.exec(source)?.[1];
    const sha256 = /private static final String SHA256 = "([^"]*)";/.exec(source)?.[1];
    if (pinned !== version) fail(`${rel(launcherPath)}: VERSION "${pinned}" is not the plugin version ${version}`);
    if (!/^[0-9a-f]{64}$/.test(sha256 ?? '')) fail(`${rel(launcherPath)}: SHA256 is not 64 lowercase hex digits`);
    const row = /^\| `eolent-cli` `([^`]+)` \| `([0-9a-f]{64})` \|$/m.exec(readme);
    if (!row) fail(`${rel(readmePath)}: the hash table has no row for eolent-cli`);
    else {
      if (row[1] !== version) fail(`${rel(readmePath)}: the hash row of eolent-cli is for ${row[1]}, not ${version}`);
      if (row[2] !== sha256) fail(`${rel(readmePath)}: the hash row of eolent-cli is not the SHA256 pinned in ${rel(launcherPath)}`);
    }
    launcher = { path: launcherPath, source, sha256 };
  }

  network.push({ manifest, version, hashes, readmePath, launcher });
}

// 2b. The description validator against its fixtures: the valid one passes (also with --for-build), the invalid one fails
// with exactly the problems in tests/descriptions/invalid.expected.txt.
{
  const script = join(root, 'plugins', 'eolent', 'skills', 'validate-description', 'check-description.mjs');
  const fixtures = join(root, 'tests', 'descriptions');
  const run = (folder, extra = []) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [script, join(fixtures, folder), ...extra], { encoding: 'utf8' }) };
    } catch (error) {
      return { code: error.status ?? -1, out: String(error.stdout ?? '') };
    }
  };
  // One pair of fixtures per format version: "valid" and "invalid" are format 1, "valid-2" and "invalid-2" format 2.
  for (const suffix of ['', '-2']) {
    for (const extra of [[], ['--for-build']]) {
      const valid = run(`valid${suffix}`, extra);
      if (valid.code !== 0) fail(`check-description.mjs ${extra.join(' ')}: the valid${suffix} fixture fails:\n${valid.out}`);
    }
    const invalid = run(`invalid${suffix}`, ['--for-build']);
    const expected = readFileSync(join(fixtures, `invalid${suffix}.expected.txt`), 'utf8');
    if (invalid.code !== 1) fail(`check-description.mjs: the invalid${suffix} fixture exits ${invalid.code}, not 1`);
    if (invalid.out !== expected) fail(`check-description.mjs: the invalid${suffix} fixture's problems differ from tests/descriptions/invalid${suffix}.expected.txt:\n${invalid.out}`);
  }
}

// 2c. The sample check against its fixtures (samples of tests/descriptions/valid): the valid one passes, the invalid one
// fails with exactly tests/samples/invalid.expected.txt. --fixture: the fixtures live in this git working tree.
{
  const script = join(root, 'plugins', 'eolent', 'skills', 'export-sample', 'check-sample.mjs');
  const description = join(root, 'tests', 'descriptions', 'valid');
  const samples = join(root, 'tests', 'samples');
  const run = (folder) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [script, description, join(samples, folder), '--fixture'], { encoding: 'utf8' }) };
    } catch (error) {
      return { code: error.status ?? -1, out: String(error.stdout ?? '') };
    }
  };
  const valid = run('valid');
  if (valid.code !== 0) fail(`check-sample.mjs: the valid sample fails:\n${valid.out}`);
  const invalid = run('invalid');
  if (invalid.code !== 1) fail(`check-sample.mjs: the invalid sample exits ${invalid.code}, not 1`);
  if (invalid.out !== readFileSync(join(samples, 'invalid.expected.txt'), 'utf8')) fail(`check-sample.mjs: the invalid sample's problems differ from tests/samples/invalid.expected.txt:\n${invalid.out}`);
}

// 2d. The design check against its fixtures: the valid one passes (also with --for-build), the invalid one fails with
// exactly the warnings and problems in tests/designs/invalid.expected.txt.
{
  const script = join(root, 'plugins', 'eolent', 'skills', 'design-app', 'check-design.mjs');
  const designs = join(root, 'tests', 'designs');
  const run = (folder, extra = []) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [script, join(designs, folder), ...extra], { encoding: 'utf8' }) };
    } catch (error) {
      return { code: error.status ?? -1, out: String(error.stdout ?? '') };
    }
  };
  for (const extra of [[], ['--for-build']]) {
    const valid = run('valid', extra);
    if (valid.code !== 0 || valid.out.includes('Warning:')) fail(`check-design.mjs ${extra.join(' ')}: the valid design does not pass cleanly:\n${valid.out}`);
  }
  const invalid = run('invalid', ['--for-build']);
  if (invalid.code !== 1) fail(`check-design.mjs: the invalid design exits ${invalid.code}, not 1`);
  if (invalid.out !== readFileSync(join(designs, 'invalid.expected.txt'), 'utf8')) fail(`check-design.mjs: the invalid design's problems differ from tests/designs/invalid.expected.txt:\n${invalid.out}`);
}

// 3. The network: the pinned packages exist on nuget.org and match the README's hashes; the plugin's links answer.
// A 429 or 5xx answer is retried (github.com answers 503 now and then); the last answer counts.
async function get(url) {
  let response;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    response = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'eolent-claude-plugin-check' } });
    if (response.status !== 429 && response.status < 500) return response;
    await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
  }
  return response;
}

if (!offline) {
  for (const { manifest, version, hashes, readmePath, launcher } of network) {
    if (launcher) {
      // The jar on Maven Central has the pinned SHA-256, and the launcher is eolent-kotlin's at the tag apart from the pin.
      const jarUrl = `https://repo1.maven.org/maven2/com/eolentislabs/eolent/eolent-cli/${version}/eolent-cli-${version}.jar`;
      const jar = await get(jarUrl);
      if (!jar.ok) fail(`Maven Central: eolent-cli ${version} answered ${jar.status} (${jarUrl})`);
      else {
        const actual = createHash('sha256').update(Buffer.from(await jar.arrayBuffer())).digest('hex');
        if (actual !== launcher.sha256) fail(`${rel(launcher.path)}: the SHA-256 of eolent-cli ${version} is ${actual} on Maven Central, not ${launcher.sha256}`);
      }
      const upstream = await get(`https://raw.githubusercontent.com/eolent/eolent-kotlin/v${version}/cli/launcher/Eolent.java`);
      if (!upstream.ok) fail(`eolent-kotlin v${version}: cli/launcher/Eolent.java answered ${upstream.status}`);
      else {
        const expected = (await upstream.text()).replaceAll('{{Version}}', version).replaceAll('{{Sha256}}', launcher.sha256);
        if (expected !== launcher.source) fail(`${rel(launcher.path)}: differs from eolent-kotlin's cli/launcher/Eolent.java at v${version} apart from the pin`);
      }
    }
    for (const name of packages) {
      const id = name.toLowerCase();
      const index = await get(`https://api.nuget.org/v3-flatcontainer/${id}/index.json`);
      const versions = index.ok ? (await index.json()).versions : [];
      if (!versions.includes(version.toLowerCase())) {
        fail(`nuget.org: ${name} ${version} is not published`);
        continue;
      }
      const nupkg = await get(`https://api.nuget.org/v3-flatcontainer/${id}/${version.toLowerCase()}/${id}.${version.toLowerCase()}.nupkg`);
      if (!nupkg.ok) {
        fail(`nuget.org: ${name} ${version}: the package file answered ${nupkg.status}`);
        continue;
      }
      const actual = createHash('sha512').update(Buffer.from(await nupkg.arrayBuffer())).digest('base64');
      if (hashes[name] && hashes[name] !== actual) fail(`${rel(readmePath)}: the SHA-512 of ${name} ${version} is ${actual} on nuget.org, not ${hashes[name]}`);
    }
    for (const key of ['homepage', 'documentationUrl']) {
      if (!isHttps(manifest[key])) continue;
      const response = await get(manifest[key]);
      if (response.status !== 200 || !response.url.startsWith('https://')) fail(`${key} ${manifest[key]} answered ${response.status} at ${response.url}`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.map((p) => `- ${p}`).join('\n'));
  console.error(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: ${plugins.length} plugin(s) checked${offline ? ' (offline)' : ', with nuget.org and the links'}.`);
