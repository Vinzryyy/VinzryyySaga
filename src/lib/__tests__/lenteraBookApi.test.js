// @vitest-environment node
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { generateKeyPairSync, randomBytes, scryptSync } from 'node:crypto';
import handler from '../../../api/lentera-harapan.js';
import { validateWish } from '../lenteraBook';

const hash = (pw) => {
  const salt = randomBytes(16);
  const h = scryptSync(pw, salt, 32, { N: 1024, r: 8, p: 1 });
  return ['scrypt', 1024, 8, 1, salt.toString('base64'), h.toString('base64')].join('$');
};
const PW = { mon: 'pw-mon', tue: 'pw-tue', wed: 'pw-wed', thu: 'pw-thu', fri: 'pw-fri', sat: 'pw-sat' };
const HASHES = Object.fromEntries(Object.entries(PW).map(([d, p]) => [d, hash(p)]));
const MONDAY = new Date(Date.UTC(2026, 10, 16, 5));
const BASE = 'https://test-default-rtdb.firebaseio.com';
const CID = 'abcdef0123456789abcdef0123456789';

describe('validateWish', () => {
  it('membersihkan; nama boleh kosong', () => {
    expect(validateWish({ name: '  Arme ', msg: ' Semoga   bahagia\u0007 selalu ' })).toEqual({ wish: { name: 'Arme', msg: 'Semoga bahagia selalu' } });
    expect(validateWish({ msg: 'Semoga sehat' }).wish.name).toBe('');
  });
  it('menolak terlalu pendek/panjang, tautan, nama aneh', () => {
    expect(validateWish({ msg: 'ok' }).error).toMatch(/pendek/);
    expect(validateWish({ msg: 'a'.repeat(141) }).error).toMatch(/140/);
    expect(validateWish({ msg: 'cek www.spam.example' }).error).toMatch(/tautan/);
    expect(validateWish({ name: '<b>', msg: 'Semoga sehat' }).error).toMatch(/Nama/);
  });
});

describe('handler /api/lentera-harapan', () => {
  const res = () => {
    const r = { statusCode: 0, body: null, headers: {} };
    r.status = (c) => { r.statusCode = c; return r; };
    r.json = (b) => { r.body = b; return r; };
    r.setHeader = (k, v) => { r.headers[k] = v; };
    return r;
  };
  const req = (body, ip = '2.2.2.2', method = 'POST') => ({ method, body, headers: { 'x-forwarded-for': ip } });
  const mockDb = (data = {}) => {
    const calls = [];
    vi.stubGlobal('fetch', vi.fn(async (url, opts = {}) => {
      if (url === 'https://oauth2.googleapis.com/token') return { ok: true, json: async () => ({ access_token: 'tok', expires_in: 3600 }) };
      const path = url.slice(BASE.length + 1).replace(/\.json$/, '');
      const body = opts.body ? JSON.parse(opts.body) : undefined;
      calls.push({ method: opts.method, path, body });
      if (opts.method === 'POST') return { ok: true, json: async () => ({ name: '-Nnew' }) };
      if (opts.method === 'GET') return { ok: true, json: async () => data[path] ?? null };
      return { ok: true, json: async () => body ?? null };
    }));
    return calls;
  };

  beforeAll(() => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    vi.stubEnv('ADMIN_PASSWORD_HASHES', JSON.stringify(HASHES));
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT', JSON.stringify({ client_email: 'svc@test.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }));
    vi.stubEnv('FIREBASE_DATABASE_URL', `${BASE}/`);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('kiriman masuk antrean tidak publik, dengan hash peramban, tanpa IP', async () => {
    const calls = mockDb();
    const r = res();
    await handler(req({ action: 'submit', name: 'Arme', msg: 'Semoga lembaran barumu cerah', clientId: CID }), r);
    expect(r.statusCode).toBe(200);
    expect(calls[0].method).toBe('POST');
    expect(calls[0].path).toBe('lentera_pending');
    expect(calls[0].body).toMatchObject({ name: 'Arme', msg: 'Semoga lembaran barumu cerah' });
    expect(calls[0].body.client).toMatch(/^[0-9a-f]{20}$/);
    expect(JSON.stringify(calls[0].body)).not.toContain('2.2.2.2');
  });

  it('tidak ada GET publik; admin butuh password harian', async () => {
    mockDb();
    const g = res();
    await handler(req(undefined, '3.3.3.3', 'GET'), g);
    expect(g.statusCode).toBe(405);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(MONDAY);
    const bad = res();
    await handler(req({ action: 'list_book', password: 'pw-tue' }, '4.4.4.4'), bad);
    expect(bad.statusCode).toBe(401);
  });

  it('setuju memindahkan ke lentera_book secara atomik dan membuang hash', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(MONDAY);
    const calls = mockDb({ 'lentera_pending/-Nabc': { name: '', msg: 'Semoga sehat selalu', createdAt: 1, client: 'x'.repeat(20) } });
    const r = res();
    await handler(req({ action: 'approve', password: 'pw-mon', id: '-Nabc' }, '5.5.5.5'), r);
    expect(r.statusCode).toBe(200);
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch.path).toBe('');
    expect(patch.body['lentera_pending/-Nabc']).toBeNull();
    expect(patch.body['lentera_book/-Nabc']).toMatchObject({ name: '', msg: 'Semoga sehat selalu', createdAt: 1 });
    expect(patch.body['lentera_book/-Nabc'].client).toBeUndefined();
  });
});
