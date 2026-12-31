const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const express = require('express');
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const { Server } = require('socket.io');
const { accounts, Session, hash, secret, origin } = require('../src/auth');
const { projectRoutes } = require('../src/projects');
const Canvas = require('../src/models/Canvas');

// Use a disposable local database and synthetic sessions. No provider or production credentials.
test(
  'invitations, owner-only actions, role enforcement and durable restore',
  { skip: !process.env.TEST_MONGO_URI },
  async (t) => {
    const { io: connect } = require('socket.io-client');
    const dbName = 'graph_test_' + randomUUID().replaceAll('-', '');
    await mongoose.connect(process.env.TEST_MONGO_URI, { dbName });
    const app = express(),
      server = http.createServer(app),
      io = new Server(server);
    const accountsRouter = accounts(io);
    accountsRouter.use('/projects', projectRoutes(io));
    app.use(express.json());
    app.use('/account', accountsRouter);
    require('../src/sockets/socketManager')(io);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const url = 'http://127.0.0.1:' + server.address().port;
    const clients = [];
    t.after(async () => {
      for (const c of clients) c.disconnect();
      await io.close();
      if (mongoose.connection.name === dbName)
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });
    async function identity(user) {
      const value = secret();
      await Session.create({
        _id: hash(value),
        user,
        expires: Date.now() + 60000,
      });
      return 'ga=' + value;
    }
    const owner = await identity('one'),
      editor = await identity('two'),
      viewer = await identity('three');
    const post = (cookie, path, body) =>
      fetch(url + '/account/projects' + path, {
        method: 'POST',
        headers: { cookie, origin, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    assert.equal((await post('', '', { title: 'X' })).status, 401);
    const { id } = await (await post(owner, '', { title: 'Project' })).json();
    const action = (cookie, name, body) =>
      post(cookie, '/' + id + '/' + name, body);
    assert.equal(
      (await action(viewer, 'visibility', { visibility: 'public' })).status,
      403,
    );
    for (const [cookie, role] of [
      [editor, 'editor'],
      [viewer, 'viewer'],
    ]) {
      const invite = await (await action(owner, 'invite', { role })).json();
      const token = invite.url.split('=')[1];
      const attempts = await Promise.all([
        post(cookie, '/accept', { token }),
        post(cookie, '/accept', { token }),
      ]);
      assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 404]);
    }
    const getTicket = async (cookie) => {
      const response = await fetch(url + '/account/socket-ticket', {
        method: 'POST',
        headers: { cookie, origin, 'content-type': 'application/json' },
        body: JSON.stringify({ canvasId: id }),
      });
      assert.equal(response.status, 200);
      return (await response.json()).ticket;
    };
    assert.equal(await getTicket(''), null);
    async function join(cookie, ticket, canvas = id) {
      const s = connect(url, { extraHeaders: { cookie }, forceNew: true });
      clients.push(s);
      return new Promise((resolve, reject) => {
        s.once('connect_error', reject);
        s.on('canvas-state', (state) => resolve([s, state]));
        s.on('access-denied', () => reject(Error('denied')));
        if (ticket === undefined) s.emit('join-canvas', canvas);
        else s.emit('join-canvas', canvas, ticket);
      });
    }
    const pending = await (
      await action(owner, 'invite', { role: 'viewer' })
    ).json();
    await action(owner, 'revoke', {});
    assert.equal(
      (await post(editor, '/accept', { token: pending.url.split('=')[1] }))
        .status,
      404,
    );
    const [reader] = await join(viewer);
    const ticket = await getTicket(editor);
    assert.match(ticket, /^[\w-]{43}$/);
    await assert.rejects(join('', ticket, 'different'), /denied/);
    const [writer, initial] = await join('', ticket);
    assert.equal(initial.role, 'editor');
    await assert.rejects(join('', ticket), /denied/);
    const update = {
      nodes: [
        {
          id: 'v',
          type: 'custom',
          position: { x: 0, y: 0 },
          data: { label: 'API', code: 'sample' },
        },
      ],
      baseRevision: 0,
    };
    assert.equal(
      await reader.timeout(4000).emitWithAck('nodes-change', update),
      false,
    );
    for (const event of ['edges-change', 'code-change', 'apply-plan']) {
      assert.equal(
        await reader.timeout(4000).emitWithAck(event, { baseRevision: 0 }),
        false,
      );
    }
    assert.equal(
      await writer.timeout(4000).emitWithAck('nodes-change', update),
      true,
    );
    assert.equal(
      (await action(owner, 'checkpoint', { revision: 1, title: 'first' }))
        .status,
      200,
    );
    const v = (await Canvas.findOne({ canvasId: id })).versions[0].id;
    assert.equal(
      await writer.timeout(4000).emitWithAck('code-change', {
        baseRevision: 1,
        nodeId: 'v',
        code: 'updated',
      }),
      true,
    );
    assert.equal(
      (await action(editor, 'restore', { revision: 2, version: v })).status,
      403,
    );
    assert.equal(
      (await action(owner, 'restore', { revision: 1, version: v })).status,
      409,
    );
    assert.equal(
      (await action(owner, 'restore', { revision: 2, version: v })).status,
      200,
    );
    const saved = await Canvas.findOne({ canvasId: id });
    assert.equal(saved.revision, 3);
    assert.equal(saved.nodes[0].data.code, 'sample');
    assert.equal(saved.versions[0].nodes[0].data.code, 'updated');
    assert.equal(
      (await action(owner, 'member', { user: 'two', role: 'remove' })).status,
      200,
    );
    assert.equal(
      await writer
        .timeout(4000)
        .emitWithAck('nodes-change', { ...update, baseRevision: 3 }),
      false,
    );
    await assert.rejects(join(editor), /denied/);
    const stale = await getTicket(owner);
    const logout = await fetch(url + '/account/logout', {
      method: 'POST',
      headers: { cookie: owner, origin },
    });
    assert.equal(logout.status, 200);
    await assert.rejects(join('', stale), /denied/);
  },
);
