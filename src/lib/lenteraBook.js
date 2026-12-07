/**
 * lenteraBook — harapan Lentera Harapan (#WhenThePetalsFall) yang pemain
 * pilih untuk ikut masuk petal book untuk Eli.
 *
 * Lenteranya sendiri tetap disimpan di perangkat (lenteraHarapan.js). Kalau
 * pemain mencentang persetujuan, harapan itu juga dikirim ke
 * /api/lentera-harapan: masuk antrean RTDB /lentera_pending (tidak publik),
 * dibaca admin di /admin/lentera, dan yang disetujui pindah ke /lentera_book
 * (tidak publik juga) untuk dijilid jadi petal book dan diserahkan lewat
 * jalur resmi. validateWish() dipakai form dan server, jadi aturannya sama.
 */
export const WISH_MIN = 3;
export const WISH_MAX = 140; // sama dengan MSG_MAX lentera
export const NAME_MAX = 24;
export const NAME_RE = /^[\p{L}\p{N} ._-]{2,24}$/u;
export const ID_RE = /^[-A-Za-z0-9_]{1,40}$/;
export const API_URL = '/api/lentera-harapan';

// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
const URL_RE = /(https?:\/\/|www\.)/i;
const oneLine = (v) => String(v ?? '').replace(CONTROL_RE, ' ').replace(/\s+/g, ' ').trim();

/** Bersihkan & periksa. { wish: { name, msg } } atau { error } (aman ditampilkan). Nama boleh kosong. */
export const validateWish = (input) => {
  const src = input && typeof input === 'object' ? input : {};
  const name = oneLine(src.name);
  const msg = oneLine(src.msg);
  if (name && !NAME_RE.test(name)) {
    return { error: `Nama panggilan 2–${NAME_MAX} karakter (huruf, angka, spasi, titik, _ atau -), atau kosongkan.` };
  }
  if (msg.length < WISH_MIN) return { error: 'Harapannya terlalu pendek.' };
  if (msg.length > WISH_MAX) return { error: `Harapan maksimal ${WISH_MAX} karakter.` };
  if (URL_RE.test(msg) || URL_RE.test(name)) return { error: 'Harapan tidak boleh berisi tautan (http/www).' };
  return { wish: { name, msg } };
};

// ── Browser ──────────────────────────────────────────────────────────

const CLIENT_KEY = 'armeniaca.lenteraClient';

/** Id acak per peramban; server hanya menyimpan hash-nya. */
export const getClientId = () => {
  let id = '';
  try {
    id = localStorage.getItem(CLIENT_KEY) || '';
  } catch {
    /* diblokir */
  }
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(id)) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    try {
      localStorage.setItem(CLIENT_KEY, id);
    } catch {
      /* diblokir: id sekali pakai */
    }
  }
  return id;
};

export class LenteraApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const postLenteraApi = async (body) => {
  let r;
  try {
    r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new LenteraApiError('Tidak bisa menghubungi server.', 0);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new LenteraApiError(j.error || `HTTP ${r.status}`, r.status);
  return j;
};

/** Kirim satu harapan ke antrean petal book. */
export const sendWishToBook = ({ name, msg }) => postLenteraApi({ action: 'submit', name, msg, clientId: getClientId() });
