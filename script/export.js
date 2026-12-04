#!/usr/bin/env node
'use strict';

// Writes Herdbell Editor's changes from a clone of Zed to patches/: each
// commit on its herdbell branch since the release upstream.json names, as a
// numbered patch, in place of the patches there now.
//
//   node script/export.js ../zed
//
// Make the changes as commits on herdbell in that clone, one change to a
// commit with a message saying what and why, then export them and commit
// patches/ here. The herdbell branch has to be on that release: after
// Herdbell Editor follows a new one, rebase it there first
// (`git rebase --onto <new commit> <old commit> herdbell`).

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { read } = require('./upstream');

const PATCHES = path.join(__dirname, '..', 'patches');

const git = (dir, args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

function main() {
  const dir = process.argv[2];
  if (!dir) throw new Error('Give the clone of Zed to export from: node script/export.js ../zed');
  const { tag, commit } = read();
  try {
    git(dir, ['merge-base', '--is-ancestor', commit, 'herdbell']);
  } catch {
    throw new Error(`The herdbell branch in ${dir} isn't on Zed ${tag} (${commit.slice(0, 10)}). Rebase it there first.`);
  }
  for (const f of fs.readdirSync(PATCHES)) if (f.endsWith('.patch')) fs.rmSync(path.join(PATCHES, f));
  // No commit IDs or Git's version in them, so a patch changes only when its change does.
  const out = git(dir, ['format-patch', '--zero-commit', '--no-signature', '--output-directory', path.resolve(PATCHES), `${commit}..herdbell`]);
  const written = out.trim().split('\n').filter(Boolean);
  console.log(`${written.length} patch${written.length === 1 ? '' : 'es'} in patches/, from ${dir}'s herdbell branch on Zed ${tag}.`);
}

try {
  main();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
