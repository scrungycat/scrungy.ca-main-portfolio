// Backend for scrungy.ca. Cloudflare serves everything in public/ by itself;
// this script only runs for requests that match no file, which is mainly /api/*.
import { checkAccess } from './access.js';

const MODES = ['Online', 'Away', 'Busy'];
const MAX_PENDING = 500; // stops a flood from filling the database

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const fail = (status, error) => json({ error }, status);

// Removes control and text-direction characters, then trims
const clean = (v, max) => typeof v === 'string'
  ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max)
  : '';

// Writes must be JSON sent from our own pages
async function readBody(request, url) {
  if (request.headers.get('Origin') !== url.origin) return null;
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return null;
  if (Number(request.headers.get('Content-Length') || 0) > 8192) return null;
  try {
    const text = await request.text();
    const body = text.length > 8192 ? null : JSON.parse(text);
    return body && typeof body === 'object' ? body : null;
  } catch { return null; }
}

const visitorKey = request => request.headers.get('CF-Connecting-IP') || 'unknown';

async function getState(env) {
  const [visits, status, messages] = await env.DB.batch([
    env.DB.prepare('SELECT visits FROM counter WHERE id = 1'),
    env.DB.prepare('SELECT mode, text FROM status WHERE id = 1'),
    env.DB.prepare('SELECT id, name, body, created FROM messages WHERE approved = 1 ORDER BY id DESC LIMIT 50'),
  ]);
  return json({ visits: visits.results[0].visits, status: status.results[0], messages: messages.results, siteKey: env.TURNSTILE_SITE_KEY });
}

async function addVisit(request, env, url) {
  if (!await readBody(request, url)) return fail(400, 'Bad request');
  const { success } = await env.VISIT_LIMIT.limit({ key: visitorKey(request) });
  if (!success) return fail(429, 'Too many visits at once');
  return json(await env.DB.prepare('UPDATE counter SET visits = visits + 1 WHERE id = 1 RETURNING visits').first());
}

async function passedTurnstile(token, request, env, url) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: request.headers.get('CF-Connecting-IP') || undefined }),
  });
  const r = await res.json();
  return r.success === true && r.action === 'guestbook' && r.hostname === url.hostname;
}

async function addMessage(request, env, url) {
  const body = await readBody(request, url);
  if (!body) return fail(400, 'Bad request');
  const name = clean(body.name, 30), text = clean(body.text, 280);
  if (!name || !text) return fail(400, 'Add a name and a message.');
  const { success } = await env.MESSAGE_LIMIT.limit({ key: visitorKey(request) });
  if (!success) return fail(429, 'That was quick! Wait a minute, then try again.');
  if (!env.TURNSTILE_SECRET_KEY) return fail(503, 'The guestbook is not set up yet.');
  if (!await passedTurnstile(body.token, request, env, url)) return fail(403, 'The spam check did not pass. Please try again.');
  const saved = await env.DB.prepare('INSERT INTO messages (name, body) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM messages WHERE approved = 0) < ?3 RETURNING id')
    .bind(name, text, MAX_PENDING).first();
  return saved ? json({ ok: true }, 201) : fail(503, 'The guestbook is full right now. Please come back later.');
}

async function admin(request, env, url) {
  if (!await checkAccess(request, env)) return fail(401, 'Sign in first');
  const path = url.pathname.slice('/api/admin/'.length), method = request.method;

  if (path === 'messages' && method === 'GET') {
    const [pending, approved, status, visits] = await env.DB.batch([
      env.DB.prepare('SELECT id, name, body, created FROM messages WHERE approved = 0 ORDER BY id LIMIT 100'),
      env.DB.prepare('SELECT id, name, body, created FROM messages WHERE approved = 1 ORDER BY id DESC LIMIT 200'),
      env.DB.prepare('SELECT mode, text FROM status WHERE id = 1'),
      env.DB.prepare('SELECT visits FROM counter WHERE id = 1'),
    ]);
    return json({ pending: pending.results, approved: approved.results, status: status.results[0], visits: visits.results[0].visits });
  }
  if (method !== 'POST') return fail(404, 'Not found');
  const body = await readBody(request, url);
  if (!body) return fail(400, 'Bad request');

  if (path === 'status') {
    if (!MODES.includes(body.mode)) return fail(400, 'Unknown status');
    const status = { mode: body.mode, text: clean(body.text, 80).replace(/\n/g, ' ') };
    await env.DB.prepare('UPDATE status SET mode = ?1, text = ?2 WHERE id = 1').bind(status.mode, status.text).run();
    return json(status);
  }
  const sql = { approve: 'UPDATE messages SET approved = 1 WHERE id = ?1', hide: 'UPDATE messages SET approved = 0 WHERE id = ?1', delete: 'DELETE FROM messages WHERE id = ?1' };
  if (Object.hasOwn(sql, path)) {
    if (!Number.isInteger(body.id)) return fail(400, 'Bad message id');
    const r = await env.DB.prepare(sql[path]).bind(body.id).run();
    return r.meta.changes ? json({ ok: true }) : fail(404, 'That message is gone');
  }
  return fail(404, 'Not found');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), route = request.method + ' ' + url.pathname;
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (url.pathname.startsWith('/api/admin/')) return await admin(request, env, url);
      if (route === 'GET /api/state') return await getState(env);
      if (route === 'POST /api/visit') return await addVisit(request, env, url);
      if (route === 'POST /api/messages') return await addMessage(request, env, url);
      return fail(404, 'Not found');
    } catch (e) {
      console.error(route, e);
      return fail(500, 'Something broke on the server.');
    }
  },
};
