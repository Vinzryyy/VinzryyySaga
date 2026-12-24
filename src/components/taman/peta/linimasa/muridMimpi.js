/**
 * Tiga murid baru di Pulau Mimpi: siapa mereka, apa katanya di tiap bagian
 * cerita, dan ke mana mereka berjalan sekarang. Saat ikut, mereka menapaki
 * bekas langkah pengunjung sendiri, jadi tidak pernah menembus tembok.
 */
import { BABAK_MIMPI, LETAK_MURID, getMimpi, tempatMurid } from './jejakMimpi';

const JARAK = 0.14;
let bekas = [];
/** Dipanggil CeritaMimpi selama pengunjung berjalan di pulau. */
export function catatBekas(x, z) {
  const a = bekas.at(-1);
  if (a && Math.hypot(a[0] - x, a[1] - z) < JARAK) return;
  if (a && Math.hypot(a[0] - x, a[1] - z) > 2) bekas = []; // pindah tempat
  bekas.push([x, z]);
  if (bekas.length > 60) bekas.shift();
}
export const lupakanBekas = () => {
  bekas = [];
};
/** Tujuan murid ke-i: { x, z, hx, hz, gaya }. */
export function tujuanMurid(i, s = getMimpi()) {
  const di = tempatMurid(s);
  if (di === 'ikut' && bekas.length) {
    const n = Math.round((0.95 + i * 0.52) / JARAK);
    const p = bekas[Math.max(0, bekas.length - 1 - n)];
    const q = bekas.at(-1);
    // Bekasnya masih pendek: tunggu di tempat semula.
    if (bekas.length > n || s.babak >= BABAK_MIMPI) return { x: p[0], z: p[1], hx: q[0], hz: q[1], gaya: null };
  }
  const [x, z, hx, hz] = LETAK_MURID[di === 'ikut' ? (s.babak >= BABAK_MIMPI ? 'lantai' : 'bangku') : di][i];
  return { x, z, hx, hz, gaya: { bangku: 'gugup', lantai: 'tiru', panggung: 'langit', menari: 'kain', ikut: 'gugup' }[di] };
}

const KULIT = ['#e8c8a8', '#d8b08a', '#b8845c'];
export const MURID_MIMPI = [
  {
    id: 'mimpi-murid-a', nama: 'Murid yang gugup',
    kata: ['Kakiku gemetar. Kata orang nanti hilang sendiri. Nanti itu kapan?', 'Kalau Kakak jalan duluan, aku ikut di belakang.'],
    bab: [
      ['kenal', ['Pelan-pelan, ya. Aku menginjak bekas langkah Kakak.']],
      ['latihan', ['Contohkan sekali lagi. Kali ini aku lihat kakinya, bukan mukanya.']],
      ['panggung', ['Panggungnya besar. Anehnya, sekarang terasa cukup.']],
      ['menari', ['Lihat, gemetarnya hilang! Ternyata nanti itu sekarang.']],
    ],
    spec: { body: 'remaja', outfit: 'shirt', top: '#f6e2e6', jacket: '#c65a78', bottom: '#3f4258', skin: KULIT[0], hair: '#2a1a12', hairStyle: 'pony', hairPin: '#f0c84a', shoes: '#f0f0f0', seed: 141 },
  },
  {
    id: 'mimpi-murid-b', nama: 'Murid yang banyak tanya',
    kata: ['Harus kaki kanan dulu, atau kiri? Kalau dua-duanya boleh tidak?'],
    bab: [
      ['kenal', ['Masih jauh? Aku tidak capek. Aku cuma bertanya.']],
      ['latihan', ['Jadi yang benar yang mana? Oh, semuanya boleh? Wah.']],
      ['panggung', ['Yang duduk di sana nanti siapa saja? Semoga banyak.']],
      ['menari', ['Aku tidak mau bertanya dulu. Aku mau menari.']],
    ],
    spec: { body: 'bocah', outfit: 'shirt', shorts: true, longSleeve: false, top: '#7cc0d8', accent: '#ffffff', pattern: 'bands', bottom: '#5a4a7a', skin: KULIT[2], hair: '#1d1712', hairStyle: 'twin', hairPin: '#ff9080', shoes: '#f0b04a', seed: 142 },
  },
  {
    id: 'mimpi-murid-c', nama: 'Murid yang diam-diam berlatih',
    kata: ['Aku sudah latihan di kamar. Tapi kamar tidak menonton balik.'],
    bab: [
      ['kenal', ['Aku di belakang saja. Dari sini semuanya kelihatan.']],
      ['latihan', ['Yang tadi sudah kuhafal. Tinggal bahuku yang belum percaya.']],
      ['panggung', ['Rasanya sama seperti kamarku. Cuma langitnya lebih tinggi.']],
      ['menari', ['Besok, kalau ada yang baru datang, biar aku yang menjemput.']],
    ],
    spec: { body: 'remaja', outfit: 'dress', longSkirt: true, top: '#8f86c0', skin: KULIT[1], hair: '#1d1712', hairStyle: 'hijab', hijab: '#f0dcc4', shoes: '#f0f0f0', seed: 143 },
  },
].map((w, i) => ({ ...w, pulau: 'mimpi', cerita: 'mimpi', di: LETAK_MURID.bangku[i].slice(0, 2), hadap: LETAK_MURID.bangku[i].slice(2), jam: [0, 24], hp: true, murid: i }));
