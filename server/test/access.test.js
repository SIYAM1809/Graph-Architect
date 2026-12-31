const { test } = require('node:test');
const assert = require('node:assert/strict');
const { role, writable, serial } = require('../src/projects');
const p = {
  owner: 'owner1',
  members: [
    { user: 'e', role: 'editor' },
    { user: 'v', role: 'viewer' },
  ],
  visibility: 'private',
};
test('project access requires an explicit membership or public read permission', () => {
  assert.equal(role(p, null), null);
  assert.equal(role(p, 'stranger'), null);
  assert.equal(role(p, 'owner1'), 'owner');
  assert.equal(role(p, 'e'), 'editor');
  assert.equal(role(p, 'v'), 'viewer');
  assert.equal(role({ ...p, visibility: 'public' }, null), 'viewer');
  assert.equal(role({ ...p, visibility: 'public' }, 'e'), 'editor');
  assert.equal(writable('viewer'), false);
  assert.equal(writable('editor'), true);
  assert.equal(writable('owner'), true);
  assert.equal(writable(null), false);
  assert.equal(role(null, null), null);
  assert.equal(role({}, 'first-visitor'), 'legacy');
});
test('per-project writes remain ordered after an operation fails', async () => {
  const seen = [];
  const first = serial('canvas', async () => {
    await new Promise((r) => setTimeout(r, 5));
    seen.push(1);
    throw Error('failed');
  });
  const second = serial('canvas', async () => seen.push(2));
  await assert.rejects(first);
  await second;
  assert.deepEqual(seen, [1, 2]);
});
