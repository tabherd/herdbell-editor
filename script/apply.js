#!/usr/bin/env node
'use strict';

// Zed at the release upstream.json names, with Herdbell Editor's patches
// applied, as commits on a branch named `patched`, so each keeps its message
// and author:
//
//   node script/apply.js            in ./zed, which git ignores, cloning Zed there first
//   node script/apply.js <folder>   in that clone of Zed instead
//
// A new clone fetches only that release, without Zed's history. The patches
// are applied in name order with `git am --3way`. One that doesn't apply stops
// it, saying which, and leaves the clone as `git am` left it to look into.
// It won't touch a clone with changes not yet committed, and never moves any
// branch but `patched`, so the herdbell branch you work on is left alone.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { read } = require('./upstream');

const ROOT = path.join(__dirname, '..');
const PATCHES = path.join(ROOT, 'patches');
// Who applied them; each patch keeps its own author.
const COMMITTER = { GIT_COMMITTER_NAME: 'Herdbell Editor', GIT_COMMITTER_EMAIL: 'herdbell@users.noreply.github.com' };

const git = (dir, args, options = {}) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...options });

const patches = () =>
  fs
    .readdirSync(PATCHES)
    .filter((f) => f.endsWith('.patch'))
    .sort();

function prepare(dir, { repository, tag, commit }) {
  if (!fs.existsSync(path.join(dir, '.git'))) {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, ['init', '-q']);
    git(dir, ['remote', 'add', 'origin', `https://github.com/${repository}`]);
  } else if (git(dir, ['status', '--porcelain', '--untracked-files=no']).trim()) {
    throw new Error(`${dir} has changes not yet committed. Commit or put them aside first.`);
  }
  const has = (() => {
    try {
      git(dir, ['cat-file', '-e', `${commit}^{commit}`], { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  })();
  if (!has) {
    // Only the release, unless the clone already has Zed's history.
    const shallow = git(dir, ['rev-parse', '--is-shallow-repository']).trim() !== 'false' || !git(dir, ['rev-list', '-n', '1', '--all']).trim();
    console.log(`Fetching Zed ${tag}…`);
    git(dir, ['fetch', '-q', ...(shallow ? ['--depth', '1'] : []), 'origin', commit], { stdio: ['ignore', 'inherit', 'inherit'] });
  }
  git(dir, ['checkout', '-q', '-B', 'patched', commit]);
}

function main() {
  const upstream = read();
  const dir = path.resolve(process.argv[2] || path.join(ROOT, 'zed'));
  prepare(dir, upstream);
  const list = patches();
  for (const name of list) {
    try {
      git(dir, ['am', '-q', '--3way', '--keep-cr', path.join(PATCHES, name)], { env: { ...process.env, ...COMMITTER } });
    } catch {
      throw new Error(`patches/${name} doesn't apply to Zed ${upstream.tag}. The clone in ${dir} is stopped at it; \`git -C ${dir} am --show-current-patch=diff\` shows it.`);
    }
    console.log(`Applied ${name}`);
  }
  console.log(`Zed ${upstream.tag} with ${list.length} patch${list.length === 1 ? '' : 'es'}, on the branch patched in ${dir}.`);
}

try {
  main();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
