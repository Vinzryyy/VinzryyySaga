/**
 * Foto dari peron: saat kereta berhenti di tujuan, kamera di luar kereta
 * memotretnya sekali. Satu foto per stasiun per cahaya (terang, senja, malam);
 * naik lagi di cahaya yang sama memperbarui fotonya. Tersimpan di perangkat
 * pengunjung saja (IndexedDB), tidak pernah dikirim ke mana pun.
 */
import { STATIONS, railAt } from './layout';
import { berhentiDi } from './jadwalKereta';

export const FOTO_W = 960;
export const FOTO_H = 640;
export const CAHAYA = [
  { id: 'terang', nama: 'Terang' },
  { id: 'senja', nama: 'Senja' },
  { id: 'malam', nama: 'Malam' },
];
/** Stasiun yang punya foto, urut jalur; Stasiun Kota tempat berangkat dan pulang. */
export const FOTO_STASIUN = STATIONS.map((S) => S.id);
export const JUMLAH_FOTO = FOTO_STASIUN.length * CAHAYA.length;

export const cahayaPada = (jam) => (jam >= 5 && jam < 16 ? 'terang' : jam >= 16 && jam < 19 ? 'senja' : 'malam');

/**
 * Letak juru foto di bingkai kereta yang berhenti: `x` ke sisi peron (minus =
 * seberang rel), `z` ke arah lokomotif, `y` di atas rel; `ke` titik bidiknya.
 */
const SUDUT = {
  kota: { x: 1.9, y: 1.6, z: 7.4, ke: [0.5, 0.8, 1.4], fov: 38 },
  bandung: { x: -5.2, y: 2.6, z: 4.6, ke: [0.8, 0.9, 1], fov: 42 }, // papan BANDUNG di atap stasiunnya terbaca
  tunas: { x: -1.6, y: 1.6, z: 8, ke: [0.4, 0.75, 1.5], fov: 38 },
  sorot: { x: -3.4, y: 1.7, z: 6.9, ke: [0.3, 0.8, 1.4], fov: 42 },
  langit: { x: -2.5, y: 1.9, z: 6.9, ke: [0.6, 0.8, 1.5], fov: 42 },
  mimpi: { x: -3.8, y: 2.3, z: 6.6, ke: [0.5, 1, 1.4], fov: 44 },
  senja: { x: -2.4, y: 1.8, z: 7.8, ke: [0.3, 0.8, 1.5], fov: 42 },
};

export function sudutFoto(id) {
  const S = STATIONS.find((q) => q.id === id);
  const A = SUDUT[id];
  if (!S || !A) return null;
  const p = railAt(berhentiDi(S));
  const dunia = (x, y, z) => ({
    x: p.x + Math.cos(p.yaw) * x * S.side + Math.sin(p.yaw) * z,
    y,
    z: p.z - Math.sin(p.yaw) * x * S.side + Math.cos(p.yaw) * z,
  });
  return { dari: dunia(A.x, A.y, A.z), ke: dunia(...A.ke), fov: A.fov };
}

/** Potongan 3:2 di tengah layar berukuran w × h, dan fov layar supaya isi potongannya selalu sama. */
export function potongan(w, h, fov) {
  const R = FOTO_W / FOTO_H;
  const q = Math.min(1, w / h / R);
  const ph = h * q;
  const pw = ph * R;
  return { x: (w - pw) / 2, y: (h - ph) / 2, w: pw, h: ph, fov: (2 * Math.atan(Math.tan((fov * Math.PI) / 360) / q) * 180) / Math.PI };
}

// ------------------------------------------------------------ simpanan

const kunci = (id, cahaya) => `${id}-${cahaya}`;
let S = { foto: {}, baru: null };
const pendengar = new Set();
const ubah = (p) => {
  S = { ...S, ...p };
  pendengar.forEach((f) => f());
};
export const getFoto = () => S;
export function subscribeFoto(f) {
  pendengar.add(f);
  muat();
  return () => pendengar.delete(f);
}
/** Foto terbaru di stasiun `id`, atau null. */
export const fotoTerbaru = (id, foto = S.foto) => CAHAYA.map((c) => foto[kunci(id, c.id)]).filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1))[0] ?? null;
export const fotoPada = (id, cahaya, foto = S.foto) => foto[kunci(id, cahaya)] ?? null;
export const jumlahFoto = (foto = S.foto) => Object.keys(foto).length;

let gudang = null;
const buka = () =>
  (gudang ??= new Promise((ok) => {
    try {
      const r = indexedDB.open('armeniaca-foto', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('rel', { keyPath: 'kunci' });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch {
      ok(null); // penyimpanan diblokir: fotonya berlaku selama kunjungan ini
    }
  }));

let dimuat = null;
function muat() {
  return (dimuat ??= buka().then(
    (db) =>
      new Promise((ok) => {
        if (!db) return ok();
        const r = db.transaction('rel').objectStore('rel').getAll();
        r.onerror = () => ok();
        r.onsuccess = () => {
          const lama = {};
          for (const f of r.result)
            if (FOTO_STASIUN.includes(f.id) && CAHAYA.some((c) => c.id === f.cahaya) && f.blob) lama[f.kunci] = { id: f.id, cahaya: f.cahaya, at: f.at, blob: f.blob, url: URL.createObjectURL(f.blob) };
          if (Object.keys(lama).length) ubah({ foto: { ...lama, ...S.foto } });
          ok();
        };
      }),
  ));
}

export async function simpanFoto(id, cahaya, blob, now = new Date()) {
  if (!blob || !FOTO_STASIUN.includes(id)) return false;
  await muat();
  const k = kunci(id, cahaya);
  const lama = S.foto[k];
  const f = { id, cahaya, at: now.toISOString(), blob, url: URL.createObjectURL(blob) };
  ubah({ foto: { ...S.foto, [k]: f }, baru: f });
  if (lama) setTimeout(() => URL.revokeObjectURL(lama.url), 8000); // gambar lamanya mungkin masih tampil
  const db = await buka();
  try {
    db?.transaction('rel', 'readwrite').objectStore('rel').put({ kunci: k, id, cahaya, at: f.at, blob });
  } catch {
    /* tetap ada di kunjungan ini */
  }
  return true;
}
