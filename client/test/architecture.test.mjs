import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import {
  topology,
  failures,
  pathToFailure,
  budget,
  exampleRates,
  schema,
} from '../src/utils/analysis.ts';
import { starterFiles } from '../src/utils/starter.ts';
import { sampleGraph } from '../src/utils/shop.ts';
import { checkFinding, panel } from '../src/utils/agents.ts';
import {
  measure,
  readSamples,
  metrics,
  clearSamples,
} from '../src/utils/telemetry.ts';

const nodes = ['Client', 'API', 'Server', 'Database'].map((label, i) => ({
  id: String(i),
  data: { label, name: i === 3 ? 'Orders' : 'Service ' + i, code: 'SECRET' },
}));
const edges = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
].map(([s, t]) => ({ source: String(s), target: String(t) }));
const parts = topology({ nodes, edges });
test('outages deduplicate shared paths, detect cycles and ignore dangling calls', () => {
  const [first] = failures(parts);
  assert.equal(first.part.id, 'c4');
  assert.equal(first.direct, 2);
  assert.equal(first.affected.length, 3);
  assert.deepEqual(pathToFailure('c1', first.next), ['c1', 'c2', 'c4']);
  const loop = topology({
    nodes,
    edges: [
      ...edges,
      { source: '3', target: '1' },
      { source: 'unknown', target: '0' },
    ],
  });
  assert.equal(failures(loop).find((r) => r.part.id === 'c4').cycle, true);
  assert.deepEqual(failures([]), []);
});
test('scenario totals use allocations, transfer and fixed costs', () => {
  assert.equal(budget(parts, exampleRates).total, 29.5);
  assert.equal(
    budget(parts, { ...exampleRates, API: 0, trafficGB: 0, fixed: 2 }).total,
    22,
  );
  assert.throws(() => budget(parts, { ...exampleRates, API: -1 }));
});
test('schema keeps identifiers separate from labels and rejects invalid columns', () => {
  for (const bad of [
    'id TEXT',
    'price REAL, PRICE INTEGER',
    'name TEXT);',
    'amount BLOB',
    '',
  ]) {
    assert.throws(() => schema(parts, { c4: bad }));
  }
  const dup = topology({
    nodes: [
      ...nodes,
      { id: 'other', data: { label: 'Database', name: 'Orders' } },
    ],
    edges,
  });
  assert.deepEqual(
    schema(dup, {}).map((d) => d.table),
    ['records_c4', 'records_c5'],
  );
});
test('review roles see topology only, the lead sees both reports and activity excludes content', async (t) => {
  clearSamples();
  assert.throws(() =>
    checkFinding({ component: 'fake', finding: 'yes', test: 'test' }, parts),
  );
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const req = JSON.parse(options.body);
    requests.push(JSON.parse(req.prompt));
    return Response.json({
      response: JSON.stringify({
        component: 'c4',
        finding: 'Orders finding',
        test: 'Stop the store',
      }),
    });
  });
  const notes = await panel(
    parts,
    failures(parts),
    'local',
    new AbortController().signal,
    measure,
    () => {},
  );
  assert.equal(notes.length, 3);
  assert.deepEqual(
    requests.map((req) => req.prior.length),
    [0, 0, 2],
  );
  assert.ok(!JSON.stringify(requests).includes('SECRET'));
  assert.equal(metrics(readSamples()).accepted, 3);
  assert.ok(!JSON.stringify(readSamples()).includes('Orders'));
  clearSamples();
});
test(
  'generated Node prototype runs SQLite record operations and models outages',
  { timeout: 15000 },
  async (t) => {
    const folder = await mkdtemp(join(tmpdir(), 'ga-test-'));
    const files = starterFiles(
      parts,
      schema(parts, { c4: 'amount REAL, state TEXT' }),
      budget(parts, exampleRates),
      failures(parts),
    );
    assert.ok(!JSON.stringify(files).includes('SECRET'));
    for (const [name, body] of Object.entries(files))
      await writeFile(join(folder, name), body);
    const child = spawn(process.execPath, ['server.mjs'], {
      cwd: folder,
      env: { ...process.env, PORT: '0', DOWN: 'c4' },
    });
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const exit = once(child, 'exit');
        child.kill();
        await exit;
      }
      await rm(folder, { recursive: true, force: true });
    });
    const base = await new Promise((resolve, reject) => {
      child.stdout.once('data', (chunk) =>
        resolve(chunk.toString().trim().split(' ').at(-1)),
      );
      child.once('exit', () => reject(Error('Generated server did not start')));
    });
    assert.equal(
      Object.keys(files).filter((n) => n.startsWith('check-')).length,
      parts.length,
    );
    const check = spawn(process.execPath, ['check-c1.mjs'], {
      cwd: folder,
      env: { ...process.env, PORT: new URL(base).port },
    });
    let output = '';
    check.stdout.on('data', (chunk) => (output += chunk));
    assert.equal((await once(check, 'exit'))[0], 1);
    assert.match(output, /503/);
    assert.equal((await fetch(base + '/components/c1')).status, 503);
    const post = (body) =>
      fetch(base + '/records/c4', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    assert.equal((await post({ amount: 8.4, state: 'new' })).status, 201);
    assert.equal((await post({ amount: 'not numeric' })).status, 400);
    assert.equal((await post({ extra: 1 })).status, 400);
    const records = await (await fetch(base + '/records/c4')).json();
    assert.equal(records.length, 1);
    assert.equal(records[0].state, 'new');
  },
);

test('the shop tour and downloadable prototype use the same dependencies and budget', () => {
  const graph = sampleGraph();
  const shop = topology(graph);
  const risk = failures(shop);
  assert.equal(risk[0].part.name, 'Orders');
  assert.equal(risk[0].direct, 2);
  assert.equal(risk[0].affected.length, 3);
  const estimate = budget(shop, { ...exampleRates, trafficGB: 1000 });
  assert.equal(estimate.total, 115);
  const files = starterFiles(shop, schema(shop, {}), estimate, risk);
  assert.match(files['architecture.md'], /115\.00 per month/);
  assert.deepEqual(JSON.parse(files['topology.json']).parts, shop);
  graph.nodes[0].data.name = 'Edited';
  assert.equal(sampleGraph().nodes[0].data.name, 'Storefront');
});
