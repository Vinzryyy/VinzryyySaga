/**
 * /api/lentera-harapan — harapan Lentera Harapan (#WhenThePetalsFall) untuk
 * petal book Eli (/admin/lentera).
 *
 *   POST { action:'submit', name?, msg, clientId }   → { ok }
 *   POST { action:'list_pending', password }         → { ok, wishes }
 *   POST { action:'list_book', password }            → { ok, wishes }
 *   POST { action:'approve', password, id }          → { ok, id }
 *   POST { action:'reject', password, id }           → { ok }
 *
 * Tidak ada yang publik: kiriman masuk RTDB /lentera_pending, yang disetujui
 * admin pindah ke /lentera_book, dan keduanya tanpa akses klien (aturan di
 * database.rules.json). Isinya hanya untuk dijilid jadi petal book dan
 * diserahkan lewat jalur resmi. Semua tulisan lewat service account, sama
 * seperti /api/fan-stories (helper Firebase-nya dipakai ulang dari sana);
 * password admin = password harian /admin/jadwal.
 *
 * Privasi: IP hanya untuk batas laju di memori, tidak disimpan. Antrean
 * menyimpan hash kunci peramban (20 karakter) untuk mengenali spam; hash itu
 * dibuang saat disetujui.
 */
import { createHash } from 'node:crypto';
import { checkPassword } from './admin-schedule.js';
import { adminHashes, db, foreignOrigin, isConfigured, makeLimiter } from './fan-stories.js';
import { ID_RE, validateWish } from '../src/lib/lenteraBook.js';

const PENDING_PATH = 'lentera_pending';
const BOOK_PATH = 'lentera_book';
const CLIENT_RE = /^[A-Za-z0-9_-]{12,64}$/;

const submitLimit = makeLimiter(10 * 60 * 1000, 5);
const adminFailures = makeLimiter(15 * 60 * 1000, 5);

const toList = (rows) =>
  Object.entries(rows || {})
    .filter(([, v]) => v && typeof v.msg === 'string')
    .map(([id, v]) => ({ id, name: v.name || '', msg: v.msg, createdAt: Number(v.createdAt) || 0 }))
    .sort((a, b) => a.createdAt - b.createdAt);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isConfigured()) return res.status(500).json({ error: 'Lentera Harapan belum dikonfigurasi.' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (foreignOrigin(req)) return res.status(403).json({ error: 'forbidden' });

  const ip = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { action } = body;

  if (action === 'submit') {
    if (submitLimit.hit(ip)) return res.status(429).json({ error: 'Terlalu banyak lentera sekaligus. Coba lagi 10 menit lagi, ya.' });
    if (!CLIENT_RE.test(String(body.clientId || ''))) return res.status(400).json({ error: 'clientId tidak valid' });
    const { wish, error } = validateWish(body);
    if (error) return res.status(400).json({ error });
    const client = createHash('sha256').update(`lh:${body.clientId}`).digest('hex').slice(0, 20);
    try {
      await db('POST', PENDING_PATH, { ...wish, createdAt: Date.now(), client });
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('[lentera-harapan]', err);
      return res.status(502).json({ error: 'Gagal mengirim. Lenteramu tetap menyala di perangkat ini.' });
    }
  }

  if (!['list_pending', 'list_book', 'approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'action tidak dikenal' });
  }

  const hashes = adminHashes();
  if (!hashes) return res.status(500).json({ error: 'server belum dikonfigurasi (lihat docs/admin-jadwal.md)' });
  if (adminFailures.blocked(ip)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' });
  if (!checkPassword(body.password, hashes)) {
    adminFailures.hit(ip);
    await new Promise((r) => setTimeout(r, 800));
    return res.status(401).json({ error: 'Password salah untuk hari ini.' });
  }
  adminFailures.clear(ip);

  try {
    if (action === 'list_pending') return res.status(200).json({ ok: true, wishes: toList(await db('GET', PENDING_PATH)) });
    if (action === 'list_book') return res.status(200).json({ ok: true, wishes: toList(await db('GET', BOOK_PATH)) });

    const id = String(body.id || '');
    if (!ID_RE.test(id)) return res.status(400).json({ error: 'id tidak valid' });
    if (action === 'reject') {
      await db('DELETE', `${PENDING_PATH}/${id}`);
      return res.status(200).json({ ok: true });
    }
    const pending = await db('GET', `${PENDING_PATH}/${id}`);
    if (!pending) return res.status(404).json({ error: 'Harapan sudah tidak ada di antrean.' });
    const { wish, error } = validateWish(pending);
    if (error) return res.status(400).json({ error });
    await db('PATCH', '', {
      [`${BOOK_PATH}/${id}`]: { ...wish, createdAt: Number(pending.createdAt) || Date.now(), approvedAt: Date.now() },
      [`${PENDING_PATH}/${id}`]: null,
    });
    return res.status(200).json({ ok: true, id });
  } catch (err) {
    console.error('[lentera-harapan]', err);
    return res.status(502).json({ error: 'Gagal memproses ke database.' });
  }
}
