/**
 * Cahaya kota sepanjang hari (WIB): langit, kabut, matahari dan air.
 *
 *   05–07   fajar merah muda        15–18   sore keemasan
 *   07–15   langit biru bersih      18–20   senja biru-ungu, lalu malam
 *
 * Malam penuh tetap keadaan A langit (PETA_SKY.a) yang dicampur lewat
 * `golden` (dayClock.js); berkas ini mengisi keadaan B sesuai jam.
 * Matahari bergerak dari timur (+x) ke barat (−x) lewat selatan; malam hari
 * bulan menempuh busur yang sama ke arah sebaliknya, jadi arah bayangan
 * tidak pernah meloncat.
 */
import * as THREE from 'three';

// jam, langit atas, langit tengah, kabut/cakrawala, cakram, cahaya kunci, ambien, isi, air dalam, air dangkal, kuat kunci, kuat ambien, IBL
const KUNCI = [
  [0, '#141d48', '#2c3468', '#2a3260', '#8c9ad0', '#a8b8ee', '#7a88c0', '#4a5a90', '#0b1628', '#17323f', 1.3, 0.85, 0.16],
  [4.5, '#2f4080', '#b58cae', '#b896ac', '#ffc4a4', '#ffd0b8', '#c0b4cc', '#7a88b8', '#16304a', '#2f6670', 0.9, 0.5, 0.18],
  [6, '#4f82c4', '#f0c6ae', '#f0d2c0', '#ffe2b8', '#ffe2be', '#ecdcd4', '#a8bce4', '#1e5470', '#4e9c98', 1, 0.6, 0.28],
  [8, '#3a86d0', '#9ed0ee', '#cfe6ee', '#fff2d2', '#fff0d2', '#e8f0f4', '#a8c8ee', '#1c6488', '#58b4ae', 1.12, 0.7, 0.34],
  [12, '#2c7ccc', '#84c4ee', '#c0e0f0', '#fff8e6', '#fff6e6', '#e8f2f8', '#a8ccf2', '#17648e', '#54b8b4', 1.16, 0.74, 0.36],
  [15, '#3682ca', '#9acdec', '#d2e4e8', '#fff0ce', '#fff0d2', '#f0f0ea', '#a8c8ee', '#1c628a', '#56b2ac', 1.14, 0.7, 0.34],
  [16.8, '#4a7ebe', '#f0d2a8', '#f2dcbc', '#ffdca2', '#ffdcaa', '#f6e6cc', '#a8bce4', '#22566e', '#569c92', 1.12, 0.62, 0.3],
  [17.9, '#4864a8', '#f2ac86', '#f0b89a', '#ffc084', '#ffc894', '#f0d2be', '#98a8dc', '#1f4460', '#4a8080', 1.05, 0.56, 0.26],
  [18.9, '#34458a', '#c28ca8', '#b08ea8', '#ffac8c', '#f0c0b0', '#c4b4d0', '#7a88c0', '#162f4c', '#2f5c68', 1.08, 0.66, 0.22],
  [20, '#1e2a5e', '#4c4e90', '#484e86', '#a8a8e0', '#b8c0ee', '#8c94cc', '#5464a0', '#0e1c34', '#1c3a4a', 1.25, 0.8, 0.16],
  [24, '#141d48', '#2c3468', '#2a3260', '#8c9ad0', '#a8b8ee', '#7a88c0', '#4a5a90', '#0b1628', '#17323f', 1.3, 0.85, 0.16],
];
const WARNA = ['top', 'mid', 'fog', 'sun', 'key', 'ambient', 'fill', 'deep', 'shallow'];
const ANGKA = ['kunci', 'ambien', 'ibl'];

/** Sudut busur matahari/bulan: 0 = timur, π = barat. */
export function sudutMatahari(h) {
  const x = ((h % 24) + 24) % 24;
  if (x >= 5.5 && x <= 18.5) return ((x - 5.5) / 13) * Math.PI;
  const m = x > 18.5 ? x - 18.5 : x + 5.5;
  return (1 - m / 11) * Math.PI;
}

/** Semua warna dan arah untuk jam `h` (objek baru tiap panggilan). */
export function cahayaPada(h) {
  const x = ((h % 24) + 24) % 24;
  let i = 1;
  while (i < KUNCI.length - 1 && KUNCI[i][0] < x) i++;
  const a = KUNCI[i - 1];
  const b = KUNCI[i];
  const t = (x - a[0]) / (b[0] - a[0]);
  const out = {};
  WARNA.forEach((n, k) => (out[n] = new THREE.Color(a[k + 1]).lerp(new THREE.Color(b[k + 1]), t)));
  ANGKA.forEach((n, k) => (out[n] = a[k + 10] + (b[k + 10] - a[k + 10]) * t));
  const s = sudutMatahari(x);
  const c = Math.cos(s);
  const n = Math.sin(s);
  out.arahLangit = new THREE.Vector3(c * 0.94, 0.13 + 0.6 * n, 0.33 + 0.25 * n).normalize();
  // Cahaya kunci lebih tinggi dari cakramnya (paling rendah ±32°), supaya
  // bayangan bangunan tidak menutupi separuh kota.
  out.posKunci = [c * 12, 8 + 5 * n, 4.2 + 4 * n];
  return out;
}
