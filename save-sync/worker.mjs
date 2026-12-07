const MAX_SAVE = 512 * 1024;
const PAIR_LIFETIME = 5 * 60 * 1000;
const MAX_DEVICES = 16;
const UTC_DAY_MS = 24 * 60 * 60 * 1000;
const JSON_HEADERS = { 'Cache-Control': 'no-store' };
const json = (data = {}, status = 200) => Response.json(data, { status, headers: JSON_HEADERS });
const bytes = new TextEncoder();
const hex = buffer => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2, '0')).join('');
const secret = size => hex(crypto.getRandomValues(new Uint8Array(size)).buffer);
const digest = async token => hex(await crypto.subtle.digest('SHA-256', bytes.encode(token)));
const key = (value, length) => typeof value === 'string' && value.length === length && /^[a-f0-9]+$/.test(value);
const paths = /^\/slots\/([a-f0-9]{32})\/(save|invite|join|unlink|revoke-others)$/;
const methods = { GET: ['save'], PUT: ['save'], POST: ['invite', 'join', 'unlink', 'revoke-others'] };

async function payload(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0, text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2 * MAX_SAVE + 1024) {
      await reader.cancel();
      throw new RangeError('Request too large');
    }
    text += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(text + decoder.decode()); } catch { return null; }
}

function validSave(text) {
  if (typeof text !== 'string' || bytes.encode(text).length > MAX_SAVE) return false;
  try {
    const data = JSON.parse(text);
    return Number.isInteger(data?.v) && Array.isArray(data.rooms);
  } catch { return false; }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (origin !== env.SAVE_ORIGIN) return json({}, 403);
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
      'Vary': 'Origin',
    };
    const respond = response => {
      const headers = new Headers(response.headers);
      for (const [name, value] of Object.entries(cors)) headers.set(name, value);
      return new Response(response.body, { status: response.status, headers });
    };
    if (request.method === 'OPTIONS') return respond(new Response(null, { status: 204 }));

    const path = new URL(request.url).pathname, match = path.match(paths);
    const create = request.method === 'POST' && path === '/slots';
    if (!create && (!match || !methods[request.method]?.includes(match[2]))) return respond(json({}, 404));
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    if (!(await env.REQUEST_LIMIT.limit({ key: ip })).success ||
      (create && !(await env.CREATE_LIMIT.limit({ key: ip })).success)) return respond(json({}, 429));

    if (!create) {
      const [, slot, action] = match;
      const stub = env.SAVES.get(env.SAVES.idFromName(slot));
      return respond(await stub.fetch(new Request('https://save-slot/' + action, request)));
    }

    let body;
    try { body = await payload(request); } catch (error) {
      if (error instanceof RangeError) return respond(json({}, 413));
      throw error;
    }
    if (!validSave(body?.save)) return respond(json({}, 400));

    const quota = env.SIGNUP_QUOTA.get(env.SIGNUP_QUOTA.idFromName('daily-signups'));
    const reservation = await quota.fetch('https://signup-quota/', { method: 'POST' }).catch(() => json({}, 503));
    if (!reservation.ok) return respond(reservation);

    const slot = secret(16);
    const stub = env.SAVES.get(env.SAVES.idFromName(slot));
    const response = await stub.fetch('https://save-slot/create', {
      method: 'POST', body: JSON.stringify({ save: body.save }),
    });
    return respond(response.ok ? json({ slot, ...await response.json() }, 201) : response);
  },
};

// Every Worker location shares this one object's counter. Replace yesterday's count on the first signup of a new UTC day.
export class SignupQuota {
  constructor(ctx, env) {
    this.limit = /^\d+$/.test(env.SIGNUPS_PER_DAY) ? Number(env.SIGNUPS_PER_DAY) : NaN;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS daily_signups (id INTEGER PRIMARY KEY, day INTEGER NOT NULL, used INTEGER NOT NULL)');
  }

  fetch(request) {
    if (request.method !== 'POST') return json({}, 405);
    if (!Number.isSafeInteger(this.limit)) return json({}, 503);
    if (this.limit === 0) return json({ code: 'signup_cap' }, 429);
    const day = Math.floor(Date.now() / UTC_DAY_MS);
    // The check and increment are one SQLite statement, including when two locations try to take the last slot.
    const result = this.sql.exec(`
      INSERT INTO daily_signups (id, day, used) VALUES (1, ?, 1)
      ON CONFLICT(id) DO UPDATE SET day = excluded.day,
        used = CASE WHEN daily_signups.day = excluded.day THEN daily_signups.used + 1 ELSE 1 END
      WHERE daily_signups.day < excluded.day OR (daily_signups.day = excluded.day AND daily_signups.used < ?)
      RETURNING used
    `, day, this.limit);
    return result.toArray().length ? new Response(null, { status: 204 }) : json({ code: 'signup_cap' }, 429);
  }
}

export class SaveSlot {
  constructor(ctx) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS save (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, snapshot TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS devices (token TEXT PRIMARY KEY)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS invite (id INTEGER PRIMARY KEY, token TEXT NOT NULL, expires INTEGER NOT NULL)');
  }

  snapshot() {
    return this.sql.exec('SELECT revision, snapshot AS save FROM save WHERE id = 1').toArray()[0];
  }

  async fetch(request) {
    try {
      const action = new URL(request.url).pathname.slice(1);
      const body = request.method === 'GET' ? null : await payload(request);
      if (action === 'create' || action === 'join') return await this.link(action, body);
      const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
      if (!token) return json({}, 401);
      const hash = await digest(token);
      return this.ctx.storage.transactionSync(() => {
        if (!this.sql.exec('SELECT 1 FROM devices WHERE token = ?', hash).toArray().length) return json({}, 401);
        if (action === 'invite') {
          const code = secret(16);
          this.sql.exec('INSERT OR REPLACE INTO invite VALUES (1, ?, ?)', code, Date.now() + PAIR_LIFETIME);
          return json({ code });
        }
        if (action === 'revoke-others') {
          this.sql.exec('DELETE FROM devices WHERE token <> ?', hash);
          this.sql.exec('DELETE FROM invite');
          return json();
        }
        if (action === 'unlink') {
          this.sql.exec('DELETE FROM devices WHERE token = ?', hash);
          if (!this.sql.exec('SELECT 1 FROM devices LIMIT 1').toArray().length) {
            this.sql.exec('DELETE FROM invite');
            this.sql.exec('DELETE FROM save');
          }
          return json();
        }
        const current = this.snapshot();
        if (request.method === 'GET') return json(current);
        if (!validSave(body?.save) || !Number.isSafeInteger(body?.revision)) return json({}, 400);
        if (current.revision !== body.revision) return json(current, 409);
        const revision = current.revision + 1;
        this.sql.exec('UPDATE save SET revision = ?, snapshot = ? WHERE id = 1', revision, body.save);
        return json({ revision });
      });
    } catch (error) {
      if (error instanceof RangeError) return json({}, 413);
      throw error;
    }
  }

  async link(action, body) {
    if (action === 'create' ? !validSave(body?.save) : !key(body?.code, 32)) return json({}, 400);
    const token = secret(32), hash = await digest(token);
    return this.ctx.storage.transactionSync(() => {
      if (action === 'create') {
        if (this.snapshot()) return json({}, 409);
        this.sql.exec('INSERT INTO save VALUES (1, 1, ?)', body.save);
      } else {
        const invite = this.sql.exec('SELECT 1 FROM invite WHERE token = ? AND expires > ?', body.code, Date.now()).toArray();
        if (!invite.length) return json({}, 404);
        const { count } = this.sql.exec('SELECT COUNT(*) AS count FROM devices').one();
        if (count >= MAX_DEVICES) return json({}, 429);
        this.sql.exec('DELETE FROM invite');
      }
      this.sql.exec('INSERT INTO devices VALUES (?)', hash);
      return json(action === 'create' ? { token, revision: 1 } : { token, ...this.snapshot() }, 201);
    });
  }
}
