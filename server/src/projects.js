const Canvas = require('./models/Canvas');
const { hash, secret, User, origin } = require('./auth');
const { randomUUID } = require('node:crypto');
const express = require('express');
const valid = (id) => typeof id === 'string' && /^[\w-]{1,100}$/.test(id);
function role(p, user) {
  if (!p) return null;
  if (!p.owner) return 'legacy';
  if (p.owner === user) return 'owner';
  return (
    p.members?.find((m) => m.user === user)?.role ||
    (p.visibility === 'public' ? 'viewer' : null)
  );
}
const writable = (r) => ['owner', 'editor', 'legacy'].includes(r);
const room = (id) => 'canvas:' + id;
const snapshot = (p) => ({
  nodes: p.nodes,
  edges: p.edges,
  revision: p.revision || 0,
});
// Serialize membership, join, restore and edit operations in the single writer process.
const queues = new Map();
async function serial(id, work) {
  const job = (queues.get(id) || Promise.resolve()).then(work);
  const tail = job.catch(() => {});
  queues.set(id, tail);
  try {
    return await job;
  } finally {
    if (queues.get(id) === tail) queues.delete(id);
  }
}
async function refreshAccess(io, project) {
  // Remove changed subscriptions before any subsequent write in the queue.
  const peers = await io.in(room(project.canvasId)).fetchSockets();
  for (const peer of peers) {
    if (peer.data.access === role(project, peer.data.account)) continue;
    await peer.leave(room(project.canvasId));
    peer.emit('access-changed');
  }
}
function projectRoutes(io) {
  const r = express.Router();
  r.use((req, res, next) => (req.auth ? next() : res.sendStatus(401)));
  r.get('/', async (req, res) => {
    const user = req.auth.user;
    const list = await Canvas.find(
      { $or: [{ owner: user }, { 'members.user': user }] },
      'canvasId title owner visibility members updatedAt',
    )
      .sort({ updatedAt: -1 })
      .lean();
    res.json(
      list.map((p) => ({
        id: p.canvasId,
        title: p.title,
        visibility: p.visibility,
        role: role(p, user),
      })),
    );
  });
  r.post('/', async (req, res) => {
    const title = req.body?.title;
    if (typeof title !== 'string' || !title.trim() || title.length > 80)
      return res.sendStatus(400);
    const p = await Canvas.create({
      canvasId: randomUUID(),
      title: title.trim(),
      owner: req.auth.user,
      visibility: 'private',
    });
    res.status(201).json({ id: p.canvasId });
  });
  r.post('/accept', async (req, res) => {
    const token = req.body?.token;
    if (typeof token !== 'string' || token.length !== 43)
      return res.sendStatus(400);
    const digest = hash(token);
    const info = await Canvas.findOne(
      { 'invites.digest': digest },
      'canvasId',
    ).lean();
    if (!info) return res.sendStatus(404);
    return serial(info.canvasId, async () => {
      const p = await Canvas.findOne({ canvasId: info.canvasId }).select(
        '-versions -nodes -edges',
      );
      const invite = p?.invites.find(
        (i) => i.digest === digest && i.expires > new Date(),
      );
      if (!invite || !p.owner) return res.sendStatus(404);
      const user = req.auth.user;
      if (user === p.owner) return res.sendStatus(409);
      const member = p.members.find((m) => m.user === user);
      if (member) {
        if (invite.role === 'editor') member.role = 'editor';
      } else p.members.push({ user, role: invite.role });
      p.invites = p.invites.filter((i) => i.digest !== digest);
      await p.save();
      await refreshAccess(io, p);
      res.json({ id: p.canvasId });
    });
  });
  r.get('/:id', async (req, res) => {
    if (!valid(req.params.id)) return res.sendStatus(400);
    const p = await Canvas.findOne(
      { canvasId: req.params.id, owner: req.auth.user },
      'title visibility members versions.title versions.id versions.date versions.revision revision invites.expires',
    ).lean();
    if (!p) return res.sendStatus(403);
    const people = await User.find({
      _id: { $in: p.members.map((m) => m.user) },
    }).lean();
    res.json({
      title: p.title,
      visibility: p.visibility,
      revision: p.revision,
      versions: p.versions || [],
      pending: (p.invites || []).filter((i) => i.expires > new Date()).length,
      members: p.members.map((m) => ({
        ...m,
        name: people.find((u) => u._id === m.user)?.name || m.user,
      })),
    });
  });
  r.post('/:id/:action', async (req, res) => {
    const { id, action } = req.params;
    if (!valid(id)) return res.sendStatus(400);
    const b = req.body || {};
    return serial(id, async () => {
      const p = await Canvas.findOne({ canvasId: id, owner: req.auth.user });
      if (!p) return res.sendStatus(403);
      let reply = {},
        refresh = false;
      const label =
        typeof b.title === 'string' ? b.title.trim().slice(0, 80) : '';
      switch (action) {
        case 'visibility':
          if (!['public', 'private'].includes(b.visibility))
            return res.sendStatus(400);
          p.visibility = b.visibility;
          refresh = true;
          break;
        case 'invite': {
          if (!['editor', 'viewer'].includes(b.role))
            return res.sendStatus(400);
          p.invites = p.invites.filter((i) => i.expires > new Date());
          if (p.invites.length >= 20) return res.sendStatus(409);
          const token = secret();
          p.invites.push({
            digest: hash(token),
            role: b.role,
            expires: Date.now() + 86400000,
          });
          reply = { url: origin + '/workspace#invite=' + token };
          break;
        }
        case 'revoke':
          p.invites = [];
          break;
        case 'member': {
          if (!['remove', 'viewer', 'editor'].includes(b.role))
            return res.sendStatus(400);
          const m = p.members.find((m) => m.user === b.user);
          if (!m) return res.sendStatus(404);
          if (b.role === 'remove')
            p.members = p.members.filter((x) => x.user !== b.user);
          else m.role = b.role;
          refresh = true;
          break;
        }
        case 'checkpoint':
        case 'restore': {
          if (b.revision !== p.revision) return res.sendStatus(409);
          const prior =
            action === 'restore'
              ? p.versions.find((v) => v.id === b.version)
              : null;
          if (action === 'restore' && !prior) return res.sendStatus(404);
          p.versions.unshift({
            ...snapshot(p),
            date: new Date(),
            title: prior ? 'Before restore' : label || 'Revision ' + p.revision,
            id: randomUUID(),
          });
          p.versions = p.versions.slice(0, 10);
          if (prior) {
            p.nodes = prior.nodes;
            p.edges = prior.edges;
            p.revision++;
          }
          break;
        }
        default:
          return res.sendStatus(404);
      }
      await p.save();
      if (refresh) await refreshAccess(io, p);
      if (action === 'restore')
        io.to(room(id)).emit('plan-applied', snapshot(p));
      res.json(reply);
    });
  });
  return r;
}
module.exports = {
  role,
  writable,
  projectRoutes,
  valid,
  room,
  snapshot,
  serial,
};
