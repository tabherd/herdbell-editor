#!/usr/bin/env node
'use strict';

// Which Zed release Herdbell Editor is built on, as upstream.json says, and
// whether Zed has a newer one.
//
//   node script/upstream.js            says which release it's on, and Zed's latest
//   node script/upstream.js --update   moves upstream.json to Zed's latest release if it's
//                                      newer, and prints tag=<tag> for GitHub Actions
//
// Zed's latest release is its newest stable one: GitHub's "latest" leaves out
// its previews. GH_TOKEN or GITHUB_TOKEN is sent if it's set, as GitHub allows
// few requests without one.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const FILE = path.join(__dirname, '..', 'upstream.json');

const read = (file = FILE) => JSON.parse(fs.readFileSync(file, 'utf8'));

// A release's version, as numbers: v1.30.2 is [1, 30, 2].
const parts = (tag) =>
  String(tag)
    .replace(/^v/, '')
    .split(/[-+]/)[0]
    .split('.')
    .map((n) => Number(n) || 0);

// Whether release `a` is newer than release `b`.
function newer(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  }
  return false;
}

async function latestTag(repository) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'herdbell-upstream', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${repository}'s latest release.`);
  const { tag_name: tag } = await res.json();
  if (!tag) throw new Error(`${repository}'s latest release has no tag.`);
  return tag;
}

// The commit a tag names, through an annotated tag to its commit.
function commitOf(repository, tag) {
  const out = execFileSync('git', ['ls-remote', `https://github.com/${repository}`, `refs/tags/${tag}`, `refs/tags/${tag}^{}`], { encoding: 'utf8' });
  const refs = out
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));
  const commit = (refs.find(([, ref]) => ref.endsWith('^{}')) || refs[0])?.[0];
  if (!commit) throw new Error(`${repository} has no tag ${tag}.`);
  return commit;
}

async function main() {
  const current = read();
  const tag = await latestTag(current.repository);
  if (!process.argv.includes('--update')) {
    console.log(`Herdbell Editor is on ${current.repository} ${current.tag} (${current.commit.slice(0, 10)}). Zed's latest release is ${tag}.`);
    return;
  }
  if (!newer(tag, current.tag)) {
    console.error(`Herdbell Editor is on ${current.tag}, Zed's latest release.`);
    return;
  }
  const next = { ...current, tag, commit: commitOf(current.repository, tag) };
  fs.writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);
  console.error(`Zed ${tag} is out, at ${next.commit.slice(0, 10)}; Herdbell Editor is on ${current.tag}.`);
  console.log(`tag=${tag}`);
}

module.exports = { newer, parts, read };

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
