/**
 * Warga Lorong Pohon (r1) — warga fiksi kota, teks saja.
 *
 *  - Pendongeng (ReturningResidents: "Ngumpulin anak-anak yang baru
 *    dateng"): berdiri di samping bangku yang masih menunggu (bangkunya
 *    sengaja tetap kosong). Tiap kali disapa ia menceritakan satu rasi
 *    era berikutnya (ERA_DEFS), urutannya diingat di perangkat.
 *  - Anak kecil (ReturningResidents: "Cuma mau nemenin Pohon yang
 *    sendiri") di dekat ayunan.
 *
 * Aturan: judul dan tanggal bintang dikutip apa adanya dari ELI_TIMELINE;
 * tidak ada kutipan atas nama Eli.
 */
import { ELI_TIMELINE } from '../../../data/eliProfile';
import { ERA_DEFS } from '../r1/era';

const KEY = 'armeniaca.pendongengEra';
const byId = new Map(ELI_TIMELINE.map((e) => [e.id, e]));

/** Arah rasi dari jalan setapak (azimut 0 = ke depan, ke pohon tua). */
export function arahRasi(az) {
  const d = (az * 180) / Math.PI;
  const a = Math.abs(d);
  const side = d > 0 ? 'kanan' : 'kiri';
  if (a < 25) return 'di depan, di atas pohon tua';
  if (a < 75) return `di ${side} depan`;
  if (a < 125) return `di sebelah ${side}`;
  return `di ${side} belakang, di atas terowongan pertama`;
}

export function eraLines(i) {
  const era = ERA_DEFS[i % ERA_DEFS.length];
  const stars = era.milestoneIds.map((id) => byId.get(id)).filter(Boolean);
  const first = stars[0];
  const last = stars[stars.length - 1];
  const lines = [`Lihat ${arahRasi(era.azimuth)}. Orang sini menyebutnya Rasi ${era.name}.`];
  lines.push(stars.length === 1 ? 'Bintangnya cuma satu.' : `Bintangnya ${stars.length}, disambung garis tipis.`);
  if (first) lines.push(`Yang pertama menyala: ${first.title}, ${first.period}.`);
  if (last && last !== first) lines.push(`Yang terakhir: ${last.title}, ${last.period}.`);
  lines.push('Klik bintangnya kalau mau dengar ceritanya lengkap.');
  return lines;
}

export function readEraTurn() {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}
export function saveEraTurn(n) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    /* penyimpanan diblokir */
  }
}

/** Percakapan ke-`turn` (0-based): pembuka, satu rasi, atau penutup setelah ketujuhnya. */
export function pendongengLines(turn) {
  const n = ERA_DEFS.length;
  if (turn === 0) {
    return ['Duduk… eh, jangan di bangku itu. Bangku itu lagi menunggu seseorang.', 'Berdiri di sini saja, dekat aku. Langitnya sama bagusnya.', ...eraLines(0)];
  }
  if (turn % (n + 1) === n) {
    return [
      `Itu ketujuh rasinya. Dari ${ERA_DEFS[0].name} sampai ${ERA_DEFS[n - 1].name}.`,
      'Langitnya belum penuh, lho. Masih ada tempat untuk bintang yang belum menyala.',
      'Besok kuceritakan dari awal lagi. Anak-anak di sini nggak pernah bosan.',
    ];
  }
  return eraLines(turn % (n + 1));
}

/** Bintang terbaru di langit (tanggal paling akhir yang sudah lewat). */
export function bintangTerbaru(todayIso) {
  const ids = new Set(ERA_DEFS.flatMap((e) => e.milestoneIds));
  return ELI_TIMELINE.filter((e) => ids.has(e.id) && e.date && e.date <= todayIso).sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
}

const ANAK_TALKS = [
  (b) => ['Kak, tahu nggak bintang paling baru yang mana?', b ? `Kata Pendongeng: ${b.title}. Aku cari terus, belum ketemu.` : 'Aku juga nggak tahu.'],
  () => ['Aku ke sini cuma mau nemenin pohon tua di ujung itu.', 'Dia sendirian. Kalau malam, lenteranya yang nemenin. Kalau siang, aku.'],
  () => ['Bangku di sana kosong terus.', 'Kata Pendongeng, memang lagi nunggu seseorang. Jadi aku nggak pernah duduk di situ.'],
  () => ['Ayunannya bunyi kriet-kriet kalau angin lewat.', 'Aku pura-pura itu suara pohon ketawa.'],
  () => ['Burung hantunya ada tiga. Aku sudah kasih nama semua.', 'Rahasia. Nanti kalau kamu sudah lama di sini, kukasih tahu.'],
];
export function anakLines(todayIso, rnd = Math.random) {
  return ANAK_TALKS[Math.floor(rnd() * ANAK_TALKS.length)](bintangTerbaru(todayIso));
}
