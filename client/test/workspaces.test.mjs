import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canvasPath } from '../src/utils/workspaces.ts';

test('join only routes to a canvas on this origin and excludes query data', () => {
  const origin = 'https://design.example';
  assert.equal(
    canvasPath(origin + '/canvas/team-1?x=private#section', origin),
    '/canvas/team-1',
  );
  assert.equal(canvasPath('/canvas/team_2', origin), '/canvas/team_2');
  for (const input of [
    'https://other.example/canvas/team-1',
    '//other.example/canvas/team',
    '/workspace',
    '/canvas/',
    '/canvas/a/extra',
    '/canvas/a%2Fb',
  ]) {
    assert.equal(canvasPath(input, origin), null);
  }
});
