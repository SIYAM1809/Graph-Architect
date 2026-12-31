const { randomBytes, createHash } = require('node:crypto');
const { parse } = require('cookie');
const mongoose = require('mongoose');
const express = require('express');

const origin = new URL(process.env.CLIENT_ORIGIN || 'http://localhost:3000')
  .origin;
const api = new URL(process.env.API_ORIGIN || 'http://localhost:5000').origin;
const secure = api.startsWith('https:');
if (
  process.env.NODE_ENV === 'production' &&
  (!secure || !origin.startsWith('https:'))
)
  throw Error('Use HTTPS origins in production');
const options = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
const cookie = secure ? '__Host-ga' : 'ga';
const secret = () => randomBytes(32).toString('base64url');
const hash = (value) => createHash('sha256').update(value).digest('base64url');
const User = mongoose.model(
  'Account',
  new mongoose.Schema({ _id: String, name: String }, { timestamps: true }),
);
const Session = mongoose.model(
  'Session',
  new mongoose.Schema({
    _id: String,
    user: String,
    expires: { type: Date, expires: 0 },
  }),
);
const Ticket = mongoose.model(
  'SocketTicket',
  new mongoose.Schema({
    _id: String,
    sessionId: String,
    canvasId: String,
    expires: { type: Date, expires: 0 },
  }),
);
const Flow = mongoose.model(
  'LoginFlow',
  new mongoose.Schema({
    _id: String,
    binding: String,
    provider: String,
    verifier: String,
    expires: { type: Date, expires: 0 },
  }),
);
const providers = {
  github: {
    auth: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    profile: 'https://api.github.com/user',
    scope: 'read:user',
  },
  google: {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    profile: 'https://openidconnect.googleapis.com/v1/userinfo',
    scope: 'openid profile',
  },
};
function configured(name, relay = false) {
  if (!Object.hasOwn(providers, name)) return;
  const key = name.toUpperCase();
  const id = process.env[key + '_CLIENT_ID'],
    clientSecret = process.env[key + '_CLIENT_SECRET'];
  if (id && clientSecret)
    return {
      ...providers[name],
      id,
      clientSecret,
      callback: (relay ? origin : api) + '/account/' + name + '/callback',
    };
}
async function session(headers) {
  const token = parse(headers.cookie || '')[cookie];
  if (!token) return null;
  return liveSession(hash(token));
}
async function consumeTicket(ticket, canvasId) {
  if (typeof ticket !== 'string' || !/^[\w-]{43}$/.test(ticket)) return null;
  const item = await Ticket.findOneAndDelete({
    _id: hash(ticket),
    canvasId,
    expires: { $gt: new Date() },
  });
  return item ? liveSession(item.sessionId) : null;
}
async function liveSession(id) {
  if (!id) return null;
  return Session.findOne({
    _id: id,
    expires: { $gt: new Date() },
  }).lean();
}
async function json(url, init) {
  const r = await fetch(url, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error('Provider unavailable');
  return r.json();
}
function accounts(io) {
  const router = express.Router();
  router.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET' && req.headers.origin !== origin)
      return res.sendStatus(403);
    req.auth = await session(req.headers);
    next();
  });
  router.get('/me', async (req, res) => {
    const user = req.auth ? await User.findById(req.auth.user).lean() : null;
    res.json({
      user: user ? { id: user._id, name: user.name } : null,
      providers: Object.keys(providers).filter((name) => configured(name)),
    });
  });
  router.post('/socket-ticket', async (req, res) => {
    const canvasId = req.body?.canvasId;
    if (typeof canvasId !== 'string' || !/^[\w-]{1,100}$/.test(canvasId))
      return res.sendStatus(400);
    if (!req.auth) return res.json({ ticket: null });
    const ticket = secret();
    await Ticket.create({
      _id: hash(ticket),
      canvasId,
      sessionId: req.auth._id,
      expires: Date.now() + 30000,
    });
    res.json({ ticket });
  });
  async function logout(req, res) {
    if (req.auth) {
      await Session.deleteOne({ _id: req.auth._id });
      io.in('session:' + req.auth._id).disconnectSockets(true);
    }
    res.clearCookie(cookie, options);
  }
  router.post('/logout', async (req, res) => {
    await logout(req, res);
    res.json({});
  });
  router.get('/:provider/login', async (req, res) => {
    const provider = req.params.provider,
      p = configured(provider, req.get('X-Graph-Relay') === '1');
    if (!p) return res.sendStatus(404);
    const state = secret(),
      binding = secret(),
      verifier = secret();
    await Flow.create({
      _id: hash(state),
      binding: hash(binding),
      provider,
      verifier,
      expires: Date.now() + 600000,
    });
    res.cookie(cookie + '-login', binding, { ...options, maxAge: 600000 });
    const query = new URLSearchParams({
      client_id: p.id,
      redirect_uri: p.callback,
      response_type: 'code',
      scope: p.scope,
      state,
      code_challenge: hash(verifier),
      code_challenge_method: 'S256',
    });
    res.redirect(p.auth + '?' + query);
  });
  router.get('/:provider/callback', async (req, res) => {
    const provider = req.params.provider,
      p = configured(provider, req.get('X-Graph-Relay') === '1');
    const { state, code } = req.query,
      binding = parse(req.headers.cookie || '')[cookie + '-login'];
    const fail = () => res.redirect(origin + '/workspace?login=failed');
    if (!p || !binding || typeof state !== 'string' || typeof code !== 'string')
      return fail();
    const flow = await Flow.findOneAndDelete({
      _id: hash(state),
      provider,
      binding: hash(binding),
      expires: { $gt: new Date() },
    });
    if (!flow) return fail();
    res.clearCookie(cookie + '-login', options);
    try {
      const token = await json(p.token, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({
          client_id: p.id,
          client_secret: p.clientSecret,
          grant_type: 'authorization_code',
          redirect_uri: p.callback,
          code,
          code_verifier: flow.verifier,
        }),
      });
      if (!token.access_token) return fail();
      const profile = await json(p.profile, {
        headers: {
          Authorization: 'Bearer ' + token.access_token,
          Accept: 'application/json',
        },
      });
      const subject = provider === 'google' ? profile.sub : profile.id;
      if (!subject) return fail();
      const user = provider + ':' + subject;
      await User.updateOne(
        { _id: user },
        {
          $set: {
            name: String(profile.name || profile.login || provider).slice(
              0,
              100,
            ),
          },
        },
        { upsert: true },
      );
      await logout(req, res);
      const value = secret(),
        maxAge = 7 * 86400000;
      await Session.create({
        _id: hash(value),
        user,
        expires: Date.now() + maxAge,
      });
      res.cookie(cookie, value, { ...options, maxAge });
      res.redirect(origin + '/workspace');
    } catch {
      return fail();
    }
  });
  return router;
}
module.exports = {
  origin,
  accounts,
  session,
  consumeTicket,
  liveSession,
  hash,
  secret,
  User,
  Session,
};
