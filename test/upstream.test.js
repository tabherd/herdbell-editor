'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { newer, parts, read } = require('../script/upstream');

test("Zed's releases are compared by version, not as text", () => {
  assert.deepEqual(parts('v1.30.2'), [1, 30, 2]);
  assert.equal(newer('v1.31.0', 'v1.30.2'), true);
  assert.equal(newer('v1.30.10', 'v1.30.9'), true);
  assert.equal(newer('v2.0.0', 'v1.99.99'), true);
  assert.equal(newer('v1.30.2', 'v1.30.2'), false);
  assert.equal(newer('v1.30.1', 'v1.30.2'), false);
  assert.equal(newer('v1.31.0-pre', 'v1.30.2'), true, "a preview's version, should one be asked about");
});

test('upstream.json names a release of Zed and its commit', () => {
  const u = read();
  assert.equal(u.repository, 'zed-industries/zed');
  assert.match(u.tag, /^v\d+\.\d+\.\d+$/);
  assert.match(u.commit, /^[0-9a-f]{40}$/);
});
