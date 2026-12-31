import { test } from 'node:test';
import assert from 'node:assert/strict';
import { review } from '../src/utils/review.ts';

const nodes = ['Web','API','Worker','DB','Spare'].map(id => ({id, data:{label:id, code:'SECRET'}}));
const edges = [['Web','API'],['Web','Worker'],['Worker','DB'],['API','DB']]
  .map(([source,target]) => ({source,target}));

test('shared dependencies affect distinct callers once and exclude code', () => {
  const report = review(nodes, edges, 'DB');
  assert.deepEqual(report.affected, ['Worker (#3)','API (#2)','Web (#1)']);
  assert.equal(report.findings.length, 2);
  assert.ok(!report.summary.includes('SECRET'));
  assert.deepEqual(review(nodes, edges, 'Web').affected, []);
});

test('cycles terminate and disconnected edges are flagged', () => {
  const result = review(nodes, [...edges, {source:'DB',target:'Web'}, {source:'missing',target:'DB'}], 'DB');
  assert.equal(result.affected.length, 3);
  assert.match(result.summary, /missing endpoint/);
  assert.deepEqual(review([], []).affected, []);
});
