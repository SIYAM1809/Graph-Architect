const appendPlan = require('./plan');
const Canvas = require('../models/Canvas');
const {
  role,
  writable,
  room,
  snapshot,
  serial,
  valid,
} = require('../projects');
const { session, consumeTicket, liveSession } = require('../auth');

function cleanNodes(nodes) {
  if (!Array.isArray(nodes) || nodes.length > 500) return null;
  const ids = new Set(),
    out = [];
  for (const n of nodes) {
    if (
      !valid(n?.id) ||
      ids.has(n.id) ||
      !Number.isFinite(n.position?.x) ||
      !Number.isFinite(n.position?.y) ||
      !['Client', 'Server', 'Database', 'API'].includes(n.data?.label) ||
      typeof n.data.code !== 'string'
    )
      return null;
    ids.add(n.id);
    const data = { label: n.data.label, code: n.data.code };
    for (const key of ['name', 'technology'])
      if (typeof n.data[key] === 'string')
        data[key] = n.data[key].slice(0, 100);
    out.push({
      id: n.id,
      type: 'custom',
      position: { x: n.position.x, y: n.position.y },
      data,
    });
  }
  return out;
}
function cleanEdges(edges, nodes) {
  if (!Array.isArray(edges) || edges.length > 1500) return null;
  const ids = new Set(nodes.map((n) => n.id));
  if (
    edges.some(
      (e) =>
        typeof e?.id !== 'string' ||
        e.id.length > 300 ||
        !ids.has(e.source) ||
        !ids.has(e.target),
    )
  )
    return null;
  return edges.map(({ id, source, target }) => ({ id, source, target }));
}
module.exports = (io) => {
  io.on('connection', (socket) => {
    let joining = false,
      sessionId;
    socket.on('join-canvas', async (id, ticket) => {
      if (joining || socket.canvasId || !valid(id))
        return socket.emit('access-denied');
      joining = true;
      try {
        await serial(id, async () => {
          // Older same-site clients omit the ticket. Explicit null means guest.
          const auth =
            ticket === undefined
              ? await session(socket.request.headers)
              : await consumeTicket(ticket, id);
          if (ticket != null && !auth) return socket.emit('access-denied');
          const p = await Canvas.findOne({ canvasId: id })
            .select('-versions -invites')
            .lean();
          const access = role(p, auth?.user);
          if (!access || !socket.connected) return socket.emit('access-denied');
          if (auth) {
            sessionId = auth._id;
            await socket.join('session:' + sessionId);
            if (!(await liveSession(sessionId))) return socket.disconnect(true);
            const timer = setTimeout(
              () => socket.disconnect(true),
              Math.max(0, auth.expires - Date.now()),
            );
            socket.once('disconnect', () => clearTimeout(timer));
          }
          socket.data.account = auth?.user;
          socket.data.access = access;
          await socket.join(room(id));
          socket.canvasId = id;
          socket.emit('canvas-state', {
            ...snapshot(p),
            role: access,
            title: p.title,
          });
        });
      } catch {
        socket.emit('access-denied');
      } finally {
        joining = false;
      }
    });
    socket.on('cursor-move', (position) => {
      if (
        socket.canvasId &&
        Number.isFinite(position?.x) &&
        Number.isFinite(position?.y)
      )
        socket.to(room(socket.canvasId)).volatile.emit('cursor-update', {
          userId: socket.id,
          position: { x: position.x, y: position.y },
        });
    });
    for (const event of [
      'nodes-change',
      'edges-change',
      'code-change',
      'apply-plan',
      'simulate-flow',
    ]) {
      socket.on(event, async (change, ack) => {
        const id = socket.canvasId;
        const done = (ok) => {
          if (typeof ack === 'function') ack(ok);
        };
        if (!id) return done(false);
        try {
          await serial(id, async () => {
            if (!socket.connected || !socket.rooms.has(room(id)))
              return done(false);
            const [auth, p] = await Promise.all([
              liveSession(sessionId),
              Canvas.findOne({ canvasId: id })
                .select('-versions -invites')
                .lean(),
            ]);
            if (!writable(role(p, auth?.user))) return done(false);
            if (event === 'simulate-flow') {
              socket.to(room(id)).emit(event);
              return;
            }
            const reject = () => {
              socket.emit('canvas-resync', snapshot(p));
              done(false);
            };
            const state = snapshot(p);
            if (change?.baseRevision !== state.revision) return reject();
            let message;
            if (event === 'apply-plan') {
              if (!appendPlan(state, change)) return reject();
            } else {
              state.revision++;
              if (event === 'nodes-change') {
                state.nodes = cleanNodes(change.nodes);
                if (!state.nodes) return reject();
                message = [
                  'nodes-sync',
                  { nodes: state.nodes, revision: state.revision },
                ];
              } else if (event === 'edges-change') {
                state.edges = cleanEdges(change.edges, state.nodes);
                if (!state.edges) return reject();
                message = [
                  'edges-sync',
                  { edges: state.edges, revision: state.revision },
                ];
              } else {
                const { nodeId, code } = change;
                const n = state.nodes.find((n) => n.id === nodeId);
                if (!n || typeof code !== 'string') return reject();
                // Keep the original snapshot intact for conflict handling.
                state.nodes = state.nodes.map((v) =>
                  v.id === nodeId ? { ...v, data: { ...v.data, code } } : v,
                );
                message = [
                  'code-sync',
                  { nodeId, code, revision: state.revision },
                ];
              }
            }
            if (Buffer.byteLength(JSON.stringify(state)) > 800000)
              return reject();
            const result = await Canvas.updateOne(
              { _id: p._id, revision: p.revision },
              { $set: state },
            );
            if (!result.matchedCount) {
              socket.emit('access-changed');
              return done(false);
            }
            if (message) socket.to(room(id)).emit(...message);
            else io.to(room(id)).emit('plan-applied', state);
            done(true);
          });
        } catch {
          socket.emit('access-changed');
          done(false);
        }
      });
    }
    socket.on('disconnect', () => {
      if (socket.canvasId)
        socket
          .to(room(socket.canvasId))
          .emit('user-left', { userId: socket.id });
    });
  });
};
