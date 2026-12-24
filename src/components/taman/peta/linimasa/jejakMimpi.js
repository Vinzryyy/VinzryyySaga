/**
 * Bab IV di Pulau Mimpi, "Giliran Mengajari" (2025-2026): tiga murid baru yang
 * gugup dijemput di peron, diajari di lantai latihan (kali ini pengunjung yang
 * memberi contoh), diantar ke tepi panggung, lalu menari bersama di sekeliling
 * selendang. Tanggal dan kejadian dari data/eliProfile.js; muridnya karangan
 * dan bukan orang sungguhan, kalimatnya suara Armeniaca.
 */
import { buatJejak, buatTelapak, diStasiun, tenang, titik } from './jejakBersama';
import { panggungToWorld } from './konser';
import { TARI_MIMPI } from './tariMimpi';

const st = diStasiun('mimpi');
/** Lantai latihan terbuka: 2 x 2 ubin, sisi s. */
export const LANTAI_MIMPI = { x: -31.75, z: 0.05, s: 0.56 };
const s = LANTAI_MIMPI.s;
/** Ubin 0..3: baris utara (jauh dari murid) lalu selatan. */
export const pusatUbinMimpi = (i) => [LANTAI_MIMPI.x + (i % 2 ? s : -s) / 2, LANTAI_MIMPI.z + (i < 2 ? s : -s) / 2];
export const ubinMimpiDi = (x, z) => {
  const u = x - LANTAI_MIMPI.x;
  const v = z - LANTAI_MIMPI.z;
  return Math.abs(u) > s || Math.abs(v) > s ? null : (v > 0 ? 0 : 2) + (u > 0 ? 1 : 0);
};
export const BABAK_MIMPI = 3;
export const PANJANG_POLA = 4;
const depan = (lx, lz) => Object.values(panggungToWorld(lx, lz));
export const TEPI_PANGGUNG = depan(0, 4.35);

export const LANGKAH_MIMPI = [
  { id: 'tiba', ...titik(st(0.3, 0.02)), r: 1.0, judul: '2025', teks: 'Peron yang paling ramai. Di bangku ujung, ada yang belum berani berdiri.' },
  { id: 'kenal', ...titik(st(-1.15, 0.24)), r: 0.6, via: [], judul: '20 Juli 2025', teks: 'Belajar Konseling dimulai. Yang dulu trainee, kini mengajak para trainee bercerita.', butuh: tenang },
  { id: 'tim', x: -34.5, z: 8.95, r: 0.6, via: [st(0, 0.1), st(0, -2.25), [-32.32, 8.14]], judul: '20 Desember 2025', teks: 'Tiga tim lahir kembali. Namanya dipanggil bersama Team Dream.', butuh: tenang },
  { id: 'dream', x: -34.42, z: 2.6, r: 0.6, via: [[-33.9, 8.4], [-33.9, 7.8]], /* memutari lentera batu di tepi teras */ judul: '1 April 2026', teks: 'Team Dream resmi berjalan. Yang sudah lama melangkah, kini berjalan di samping yang baru mulai.', butuh: tenang },
  { id: 'latihan', x: LANTAI_MIMPI.x, z: LANTAI_MIMPI.z, r: 0.75, via: [[-34.07, 1.57], [-32.88, 0.63]], judul: 'Giliranmu mengajari', teks: 'Dulu kamu yang meniru. Sekarang injak empat ubin sesukamu, mereka yang mengikuti.', butuh: tenang },
  { id: 'panggung', ...titik(TEPI_PANGGUNG), r: 0.75, via: [[-31.75, -1.2]], judul: '24 Juli 2026', teks: 'Pertunjukan ke-400. Mereka sampai di tepi panggung, dan tidak ada lagi yang gemetar.', butuh: (q) => tenang(q) && q.babak >= BABAK_MIMPI },
  { id: 'menari', x: TARI_MIMPI.x + 1.45, z: TARI_MIMPI.z - 0.2, r: 0.6, via: [[-30.95, -1.4], [-30.9, 0.8]], judul: 'September 2026', teks: 'Ayo Senyumlah. Selendang dari Bandung itu terbang lagi, dan kali ini semua ikut menari.', butuh: tenang },
  { id: 'lanjut', x: -31.2, z: 3.95, r: 0.5, via: [], teks: 'Mereka sudah hafal langkahnya. Tinggal beberapa langkah lagi ke Terminal Senja.', butuh: tenang },
];
export const telapakMimpi = () => buatTelapak(LANGKAH_MIMPI);

// ikut: murid sudah diajak. babak: contoh yang sudah ditiru. fase: 'diam' | 'contoh' | 'tiru'. pola: ubin yang dicontohkan.
const J = buatJejak(LANGKAH_MIMPI, { babak: 0, fase: 'diam', pola: [] });
export const getMimpi = J.get;
export const setMimpi = J.set;
export const subscribeMimpi = J.subscribe;
export const resetMimpi = J.reset;
export const sampaiMimpi = J.sampai;
export const lewatMimpi = J.lewat;
export const senjaMimpi = (q = J.get()) => !q.usai && J.lewat('menari', q);
/** Di mana para murid: 'bangku' | 'ikut' | 'lantai' | 'panggung' | 'menari'. */
export function tempatMurid(q = J.get()) {
  if (J.lewat('menari', q)) return 'menari';
  if (!J.lewat('kenal', q)) return 'bangku';
  if (J.lewat('panggung', q)) return q.teks ? 'panggung' : 'ikut';
  return J.lewat('latihan', q) && q.babak < BABAK_MIMPI ? 'lantai' : 'ikut';
}
/** Pengunjung menginjak ubin p: 'catat' | 'penuh' | null. Ubin yang sama berturut-turut dihitung sekali. */
export function contohkan(p) {
  const q = J.get();
  if (q.fase !== 'contoh' || p === null || q.pola.at(-1) === p) return null;
  const pola = [...q.pola, p];
  J.set({ pola, ...(pola.length >= PANJANG_POLA ? { fase: 'tiru' } : null) });
  return pola.length >= PANJANG_POLA ? 'penuh' : 'catat';
}

/** Letak murid (i = 0..2) di tiap tempat: [x, z, hadap x, hadap z]. */
const BANGKU = [[-0.86, -0.08], [-1.52, -0.1], [-1.78, 0.12]].map((p) => st(...p));
const [HX, HZ] = st(-0.6, 0.9);
export const LETAK_MURID = {
  bangku: BANGKU.map(([x, z]) => [x, z, HX, HZ]),
  lantai: [-0.72, 0, 0.72].map((d) => [LANTAI_MIMPI.x + d, LANTAI_MIMPI.z - 1.05 - (d ? 0 : 0.16), LANTAI_MIMPI.x, LANTAI_MIMPI.z]),
  panggung: [-0.78, -0.08, 0.7].map((d) => [...depan(d, 2.95), ...depan(d * 0.6, 0)]),
  menari: [3.45, 4.05, 4.65].map((a) => [TARI_MIMPI.x + Math.sin(a) * 1.28, TARI_MIMPI.z + Math.cos(a) * 1.28, TARI_MIMPI.x, TARI_MIMPI.z]),
};
