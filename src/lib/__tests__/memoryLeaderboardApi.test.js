// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Buffer } from 'node:buffer';
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import handler, { MAX_NEW_ROWS_PER_IP, issueToken, readToken, tokenKey } from '../../../api/memory-leaderboard.js';
import { createBoard, dailySeed, gameReducer, initialGame, poolForDay } from '../memoryGame';

// The real photo pool, so the server builds the same board as the page.
const POOL = JSON.parse(readFileSync(resolve(cwd(), 'public/data/memory-pool.json'), 'utf8'));
const DB_URL = 'https://test-default-rtdb.firebaseio.com';
const T0 = Date.UTC(2026, 10, 21, 5); // 21 Nov 2026, 12:00 WIB
const TODAY = '2026-11-21';
let KEY;

/** A finished Mudah board played from memory, `gap` ms between flips. */
const playLog = (gap = 400) => {
  const { deck } = createBoard(poolForDay(POOL.items, TODAY), 'mudah', dailySeed(TODAY, 'mudah'));
  const byPhoto = {};
  deck.forEach((c, i) => (byPhoto[c.photoId] ||= []).push(i));
  let s = initialGame(deck);
  let t = 1_000_000;
  Object.values(byPhoto).forEach((pair) => pair.forEach((i) => { s = gameReducer(s, { type: 'flip', index: i, now: (t += gap) }); }));
  return s.log;
};

describe('start tokens', () => {
  it('are read back only as signed', () => {
    const key = tokenKey('k1');
    const token = issueToken(key, { date: TODAY, level: 'mudah', now: T0, nonce: 'abcdefgh1234' });
    expect(readToken(key, token)).toEqual({ d: TODAY, l: 'mudah', t: T0, n: 'abcdefgh1234' });
    expect(readToken(tokenKey('k2'), token)).toBeNull();
    const [body, mac] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ d: TODAY, l: 'mudah', t: T0 - 3_600_000, n: 'abcdefgh1234' })).toString('base64url');
    expect(readToken(key, `${forged}.${mac}`)).toBeNull();
    expect(readToken(key, `${body}.${mac}.x`)).toBeNull();
    expect(readToken(key, null)).toBeNull();
  });
});

describe('handler', () => {
  let store;
  const res = () => {
    const r = { statusCode: 0, body: null, headers: {} };
    r.status = (c) => { r.statusCode = c; return r; };
    r.json = (b) => { r.body = b; return r; };
    r.setHeader = (k, v) => { r.headers[k] = v; };
    return r;
  };
  const call = async (req) => {
    const r = res();
    await handler({ headers: { host: 'armeniaca.online', 'x-forwarded-for': '1.1.1.1' }, url: '/api/memory-leaderboard', ...req }, r);
    return r;
  };
  const start = async () => (await call({ method: 'GET', query: { level: 'mudah', start: '1' } })).body.token;
  const post = (body, ip = '1.1.1.1') => call({
    method: 'POST',
    headers: { host: 'armeniaca.online', 'x-forwarded-for': ip },
    body: { level: 'mudah', date: TODAY, name: 'Pemain', clientId: 'client-aaaaaaaa', pauses: [], ...body },
  });

  beforeAll(() => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
    KEY = tokenKey(pem);
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT', JSON.stringify({ client_email: 'svc@test.iam.gserviceaccount.com', private_key: pem }));
    vi.stubEnv('FIREBASE_DATABASE_URL', `${DB_URL}/`);
  });
  beforeEach(() => {
    store = {};
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(T0);
    vi.stubGlobal('fetch', async (url, init = {}) => {
      const ok = (body) => ({ ok: true, status: 200, json: async () => body });
      if (url === 'https://oauth2.googleapis.com/token') return ok({ access_token: 't', expires_in: 3600 });
      if (url.endsWith('/data/memory-pool.json')) return ok(POOL);
      // the database as a tree, like RTDB: a GET of a parent returns its children
      const keys = url.slice(DB_URL.length + 1, -'.json'.length).split('/');
      const last = keys.pop();
      let node = store;
      for (const k of keys) node = node[k] ??= {};
      if (init.method === 'GET') return ok(node[last] ?? null);
      node[last] = init.method === 'PATCH' ? { ...node[last], ...JSON.parse(init.body) } : JSON.parse(init.body);
      return ok(node[last]);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('hands out a start token for today and the level', async () => {
    const r = await call({ method: 'GET', query: { level: 'mudah', start: '1' } });
    expect(r.statusCode).toBe(200);
    expect(r.headers['Cache-Control']).toBe('no-store');
    expect(readToken(KEY, r.body.token)).toMatchObject({ d: TODAY, l: 'mudah', t: T0 });
  });

  it('ranks a game played after the start, once per token', async () => {
    const token = await start();
    const log = playLog();
    vi.setSystemTime(T0 + (log.at(-1)[1] - log[0][1]) + 1000);
    const r = await post({ log, token });
    expect(r.statusCode).toBe(200);
    expect(r.body).toMatchObject({ ok: true, rank: 1 });
    expect((await post({ log, token })).body.reason).toBe('reused');
  });

  it('turns down a game without a token, or longer than the time since its start', async () => {
    const log = playLog();
    expect((await post({ log })).body.reason).toBe('token');
    expect((await post({ log, token: issueToken(KEY, { date: TODAY, level: 'sedang' }) })).body.reason).toBe('token');
    const token = await start();
    vi.setSystemTime(T0 + 1000); // the log spans 4.4 s, the token is 1 s old
    expect((await post({ log, token })).body.reason).toBe('clock');
  });

  it('turns down a pace no person keeps up', async () => {
    const token = await start();
    vi.setSystemTime(T0 + 60_000);
    const r = await post({ log: playLog(150), token });
    expect(r.statusCode).toBe(400);
    expect(r.body.reason).toBe('speed');
  });

  it('lets one network add only a few rows a day', async () => {
    const log = playLog();
    for (let k = 0; k <= MAX_NEW_ROWS_PER_IP; k++) {
      vi.setSystemTime(T0);
      const token = await start();
      vi.setSystemTime(T0 + 60_000);
      const r = await post({ log, token, clientId: `client-${String(k).padStart(8, '0')}` });
      expect(r.statusCode).toBe(k < MAX_NEW_ROWS_PER_IP ? 200 : 429);
    }
    vi.setSystemTime(T0);
    const token = await start();
    vi.setSystemTime(T0 + 60_000);
    expect((await post({ log, token, clientId: 'client-other-net' }, '2.2.2.2')).statusCode).toBe(200);
    expect(JSON.stringify(store)).not.toContain('1.1.1.1'); // IPs are stored hashed
  });
});
