/**
 * Isi Pulau Tunas: ruang latihan yang terpakai di Aula Belajar, pengeras suara
 * dan bingkai lantai latihan, karangan bunga papan untuk malam pertama, gerobak
 * kaki lima, dan motor. Dibentuk di sini (bukan panggangan Blender), digabung
 * per tempat. Letaknya di tunasTata.js. Tanpa merek dan tanpa nama orang.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { roundedBox, taperedTube } from '../../kit/geometry';
import { paint } from '../../kit/paint';
import { makeRng } from '../../kit/rng';
import { TANDA } from './tunasSibuk';
import { BUNGA_PAPAN, GEROBAK, LANTAI, MOTOR, PENGERAS } from './tunasTata';

const LEWAT = { walkIgnore: true };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const taruh = (g, [x, y, z], [rx, ry, rz] = [0, 0, 0]) => g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
export const kotak = (w, h, d, p, hex, r, bulat = 0.006) => paint(taruh(roundedBox(w, h, d, Math.min(bulat, w / 2.1, h / 2.1, d / 2.1), 2, 2, 2), p, r), hex);
export const silinder = (a, b, h, p, hex, r, seg = 14) => paint(taruh(new THREE.CylinderGeometry(a, b, h, seg), p, r), hex);
export const bola = (q, p, hex, s = [1, 1, 1], seg = 10) => paint(new THREE.SphereGeometry(q, seg, Math.ceil(seg * 0.7)).scale(...s).translate(...p), hex);
export const cincin = (R, q, p, hex, r, seg = 22) => paint(taruh(new THREE.TorusGeometry(R, q, 7, seg), p, r), hex);
export const pipa = (pts, q, hex, seg = 12) => paint(taperedTube(pts.map((p) => V(...p)), q, q, { segments: seg, radial: 7, lump: 0 }), hex);
const pindah = (list, { x, z, r = 0, y = 0 }) => list.map((g) => g.rotateY(r).translate(x, y, z));

// ------------------------------------------------------------ cetakan

/** Satu gambar untuk semua tulisan; [x, y, lebar, tinggi] dalam piksel. */
const LEMBAR = 1024;
const PETAK = { bungaA: [0, 0, 512, 352], bungaB: [512, 0, 512, 352], jadwal: [0, 352, 512, 352], gerobak: [512, 352, 512, 128], samping: [512, 480, 256, 224], bungaC: [0, 704, 512, 320] };
const cetak = (nama, w, h, p, ry = 0) => {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  const [a, b, c, d] = PETAK[nama];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + uv.getX(i) * c) / LEMBAR, 1 - (b + (1 - uv.getY(i)) * d) / LEMBAR);
  return g.rotateY(ry).translate(...p);
};

function gambarSet() {
  const c = document.createElement('canvas');
  c.width = c.height = LEMBAR;
  const g = c.getContext('2d');
  if (!g) return null;
  const rnd = makeRng(1612);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const di = (nama, fn) => {
    const [x, y, w, h] = PETAK[nama];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const bungaPapan = (dasar, tepi, huruf, [atas, tengah, bawah, dari]) => (w, h) => {
    g.fillStyle = dasar;
    g.fillRect(0, 0, w, h);
    // Kelopak kecil yang ditempel rapat jadi latar.
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '60,10,30'},${0.05 + 0.1 * rnd()})`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 2 + 3 * rnd(), 0, 7);
      g.fill();
    }
    g.fillStyle = tepi;
    g.fillRect(0, h - 74, w, 74);
    const baris = (t, y, px, warna) => {
      g.font = `700 ${px}px Georgia, serif`;
      g.lineWidth = 7;
      g.strokeStyle = 'rgba(50,8,24,.55)';
      g.strokeText(t, w / 2, y + 3, w - 50);
      g.fillStyle = warna;
      g.fillText(t, w / 2, y, w - 50);
    };
    baris(atas, 72, 56, huruf);
    baris(tengah, 148, 62, '#fff8ea');
    baris(bawah, 218, 42, huruf);
    baris(dari, h - 36, 34, '#fff8ea');
  };
  di('bungaA', bungaPapan('#b02a50', '#5c1636', '#ffd66e', ['Selamat & Sukses', 'Malam Pertama', 'di Gedung Teater', 'Warga Armeniaca']));
  di('bungaB', bungaPapan('#2a6a86', '#173f5c', '#ffe08a', ['Semangat, ya!', 'Panggungnya', 'sudah menunggu', 'Penumpang Kereta']));
  di('bungaC', bungaPapan('#3f7a52', '#234a36', '#ffe08a', ['Terima Kasih', 'Sudah Datang', 'di malam yang satu ini', 'Murid Aula Belajar']));
  di('jadwal', (w, h) => {
    g.fillStyle = '#f4f5f2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,110,130,.10)';
    for (let i = 0; i < 9; i++) g.fillRect(rnd() * w * 0.7, rnd() * h, 60 + 110 * rnd(), 6 + 10 * rnd());
    g.textAlign = 'left';
    g.font = '700 44px "Comic Sans MS", "Marker Felt", cursive';
    g.fillStyle = '#1d3f8a';
    g.fillText('Jadwal latihan', 34, 48);
    g.fillRect(34, 76, 320, 4);
    g.font = '32px "Comic Sans MS", "Marker Felt", cursive';
    ['Senin: pemanasan, vokal', 'Rabu: gerak dasar', 'Jumat: formasi', 'Sabtu: ulang dari awal'].forEach((t, i) => {
      g.fillStyle = i === 3 ? '#b8322e' : '#23262b';
      g.fillText(t, 34, 118 + i * 50, w - 60);
    });
    // Denah formasi di pojok.
    g.strokeStyle = '#2f7a4a';
    g.lineWidth = 4;
    for (const [x, y] of [[380, 118], [430, 98], [480, 118], [405, 160], [455, 160]]) {
      g.beginPath();
      g.arc(x, y, 9, 0, 7);
      g.stroke();
    }
    g.textAlign = 'center';
  });
  di('gerobak', (w, h) => {
    g.fillStyle = '#f3e6c4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b3261e';
    g.fillRect(0, 0, w, 12);
    g.fillRect(0, h - 12, w, 12);
    g.font = '700 74px Georgia, serif';
    g.fillText('Bakso Mi Ayam', w / 2, h / 2 + 2, w - 40);
  });
  di('samping', (w, h) => {
    g.fillStyle = '#2f6f9c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3e6c4';
    g.font = '700 50px Georgia, serif';
    g.fillText('Hangat', w / 2, 66);
    g.fillText('tiap sore', w / 2, 122, w - 24);
    g.fillRect(36, 168, w - 72, 6);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------ Aula Belajar

/** Bingkai lokal GedungAula: lantai kayu di y 0,11; cermin di z -0,48; muka di z 0,42. */
function isiAula() {
  const Y = 0.111;
  const out = [];
  // Sepatu berjajar di dinding kiri, ujungnya ke dinding.
  ['#e8e4da', '#d9607a', '#2f4a7a', '#f0c24a', '#3a3a40'].forEach((w, i) => {
    for (const s of [-0.021, 0.021]) {
      const z = 0.3 - i * 0.095 + s;
      out.push(kotak(0.092, 0.01, 0.032, [-0.745, Y + 0.005, z], '#f4f2ec', undefined, 0.004));
      out.push(kotak(0.08, 0.02, 0.029, [-0.747, Y + 0.018, z], w, undefined, 0.009));
      out.push(kotak(0.038, 0.022, 0.028, [-0.723, Y + 0.036, z], w, undefined, 0.009));
    }
  });
  // Tas ransel dan tas jinjing bersandar.
  for (const [z, w, k] of [[-0.215, '#3f7f8f', 1], [-0.325, '#c8503a', 0.9]]) {
    out.push(kotak(0.085 * k, 0.15 * k, 0.1 * k, [-0.755, Y + 0.075 * k, z], w, [0, 0, 0.1], 0.028));
    out.push(kotak(0.03, 0.06 * k, 0.075 * k, [-0.707, Y + 0.05 * k, z], w, [0, 0, 0.1], 0.012));
    out.push(cincin(0.016, 0.004, [-0.764, Y + 0.158 * k, z], '#2a2a30', [0, Math.PI / 2, 0], 12));
  }
  // Handuk di palang balet.
  for (const [x, w] of [[-0.3, '#f2efe6'], [-0.2, '#8fc0d8'], [0.42, '#f0b0c0']]) {
    out.push(kotak(0.075, 0.17, 0.007, [x, 0.388, -0.383], w, [0.03, 0, 0], 0.003));
    out.push(kotak(0.075, 0.02, 0.036, [x, 0.471, -0.4], w, undefined, 0.009));
    out.push(kotak(0.075, 0.13, 0.007, [x, 0.408, -0.418], w, undefined, 0.003));
  }
  // Matras tergulung.
  [['#6a4a8a', 0], ['#3f8a6a', 0.075], ['#d98a3a', 0.15]].forEach(([w, d]) => {
    out.push(silinder(0.034, 0.034, 0.38, [-0.52 + d, Y + 0.19, -0.44], w, [0.06, 0, 0], 16));
    out.push(silinder(0.014, 0.014, 0.383, [-0.52 + d, Y + 0.19, -0.44], '#2a2430', [0.06, 0, 0], 10));
  });
  // Botol minum di samping pengeras suara kanan.
  [['#5ab0d8', 0], ['#f08a9a', 0.055], ['#b8d86a', 0.11]].forEach(([w, d]) => {
    out.push(silinder(0.017, 0.018, 0.085, [0.42 + d, Y + 0.043, -0.4], w, undefined, 12));
    out.push(silinder(0.011, 0.013, 0.02, [0.42 + d, Y + 0.095, -0.4], '#f4f4f0', undefined, 10));
  });
  // Kipas di dinding kanan, menghadap ruang; bilahnya mesh tersendiri (TunasHidup.jsx).
  out.push(silinder(0.075, 0.085, 0.018, [0.7, Y + 0.009, 0], '#3a4048', undefined, 20));
  out.push(silinder(0.009, 0.011, 0.2, [0.7, Y + 0.1, 0], '#c8ccd0'));
  const arah = -Math.PI / 2 - 0.35;
  const K = [];
  K.push(silinder(0.028, 0.034, 0.07, [0, 0, -0.035], '#e8eaec', [Math.PI / 2, 0, 0]));
  for (const R of [0.03, 0.062, 0.095]) for (const z of [0.012, 0.052]) K.push(cincin(R, 0.0024, [0, 0, z], '#d4d8dc', undefined, 20));
  K.push(cincin(0.1, 0.005, [0, 0, 0.032], '#e8eaec', undefined, 26));
  for (let i = 0; i < 8; i++) K.push(paint(new THREE.CylinderGeometry(0.0016, 0.0016, 0.19, 4).rotateZ((i * Math.PI) / 8).translate(0, 0, 0.053), '#d4d8dc'));
  out.push(...K.map((g) => g.rotateY(arah).translate(0.7, Y + 0.24, 0)));
  // Jam dinding di atas cermin.
  out.push(silinder(0.052, 0.052, 0.014, [0, 0.985, -0.486], '#22252a', [Math.PI / 2, 0, 0], 24));
  out.push(silinder(0.045, 0.045, 0.016, [0, 0.985, -0.484], '#f6f4ec', [Math.PI / 2, 0, 0], 24));
  out.push(kotak(0.005, 0.034, 0.003, [0.006, 0.999, -0.474], '#22252a', [0, 0, -0.35], 0.001));
  out.push(kotak(0.006, 0.024, 0.003, [-0.009, 0.99, -0.474], '#22252a', [0, 0, 1.0], 0.001));
  // Papan tulis di dinding kanan.
  out.push(kotak(0.016, 0.37, 0.52, [0.808, 0.73, -0.08], '#9aa2a8', undefined, 0.005));
  out.push(kotak(0.03, 0.012, 0.3, [0.795, 0.542, -0.08], '#9aa2a8', undefined, 0.004));
  ['#1d3f8a', '#b8322e', '#23262b'].forEach((w, i) => out.push(silinder(0.005, 0.005, 0.05, [0.79, 0.554, -0.16 + i * 0.07], w, [Math.PI / 2, 0, 0], 8)));
  // Tanda silang lakban: tempat berdiri tiap penari.
  for (const [x, z] of TANDA) for (const r of [Math.PI / 4, -Math.PI / 4]) out.push(paint(new THREE.PlaneGeometry(0.075, 0.013).rotateX(-Math.PI / 2).rotateY(r).translate(x, Y + 0.003 + (r > 0 ? 0.0006 : 0), z), '#f0c23a'));
  // Peti kayu untuk barang yang tertinggal.
  for (const s of [-1, 1]) {
    out.push(kotak(0.27, 0.09, 0.01, [0.58, Y + 0.048, 0.27 + s * 0.07], '#a9743f', undefined, 0.003));
    out.push(kotak(0.01, 0.09, 0.15, [0.58 + s * 0.13, Y + 0.048, 0.27], '#94632f', undefined, 0.003));
  }
  out.push(kotak(0.26, 0.01, 0.14, [0.58, Y + 0.008, 0.27], '#7d5327', undefined, 0.003));
  return { badan: mergeGeometries(out), gambar: cetak('jadwal', 0.49, 0.337, [0.799, 0.73, -0.08], -Math.PI / 2) };
}

/** Tiga bilah kipas, porosnya di titik nol. */
export const bilahKipas = () => mergeGeometries([0, 1, 2].map((i) => paint(new THREE.SphereGeometry(0.04, 10, 6).scale(0.55, 1, 0.09).translate(0, 0.045, 0).rotateZ((i * Math.PI * 2) / 3), '#5aa0c8')));

// ------------------------------------------------------------ lantai latihan

function isiLantai() {
  const out = [];
  const L = LANTAI.s;
  // Bingkai baja, lis tengah, dan karet di sudut.
  for (const s of [-1, 1]) {
    out.push(kotak(2 * L + 0.13, 0.05, 0.055, [LANTAI.x, 0.024, LANTAI.z + s * (L + 0.032)], '#2c3036', undefined, 0.008));
    out.push(kotak(0.055, 0.05, 2 * L + 0.02, [LANTAI.x + s * (L + 0.032), 0.024, LANTAI.z], '#2c3036', undefined, 0.008));
    for (const t of [-1, 1]) out.push(kotak(0.085, 0.056, 0.085, [LANTAI.x + s * (L + 0.032), 0.026, LANTAI.z + t * (L + 0.032)], '#e0a92e', undefined, 0.012));
  }
  const tegak = [];
  for (const P of PENGERAS) {
    // Pengeras suara di atas tripod.
    const B = [];
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      B.push(pipa([[Math.sin(a) * 0.13, 0.008, Math.cos(a) * 0.13], [Math.sin(a) * 0.05, 0.12, Math.cos(a) * 0.05], [0, 0.17, 0]], 0.007, '#1f2226', 6));
    }
    B.push(silinder(0.011, 0.011, 0.4, [0, 0.3, 0], '#1f2226'));
    B.push(kotak(0.19, 0.32, 0.16, [0, 0.62, 0], '#24262a', undefined, 0.016));
    B.push(kotak(0.165, 0.29, 0.01, [0, 0.62, 0.078], '#121316', undefined, 0.004));
    for (const [y, q] of [[0.565, 0.062], [0.705, 0.034]]) {
      B.push(cincin(q, 0.007, [0, y, 0.083], '#4a4e55', undefined, 24));
      B.push(bola(q * 0.92, [0, y, 0.078], '#2f3238', [1, 1, 0.14], 14));
      B.push(bola(q * 0.34, [0, y, 0.085], '#60656d', [1, 1, 0.3], 10));
    }
    tegak.push(...pindah(B, P));
    out.push(pipa([[P.x, 0.02, P.z + 0.05], [P.x + (LANTAI.x - P.x) * 0.2, 0.014, P.z + 0.3], [P.x + (LANTAI.x - P.x) * 0.1, 0.014, LANTAI.z - L - 0.05]], 0.006, '#17181a', 14));
  }
  return { datar: mergeGeometries(out), tegak: mergeGeometries(tegak) };
}

// ------------------------------------------------------------ karangan bunga papan

/** Satu papan bunga per letak di `daftar`; `tulisan` nama petak gambarnya. */
export function karanganBunga(daftar, tulisan) {
  const rnd = makeRng(48);
  const badan = [];
  const gambar = [];
  const rapi = new THREE.SphereGeometry(1, 7, 5);
  const kelopak = new THREE.SphereGeometry(1, 5, 4).scale(0.5, 0.36, 0.34);
  const tua = (w, k) => `#${new THREE.Color(w).multiplyScalar(k).getHexString()}`;
  daftar.forEach((P, n) => {
    const B = [];
    const W = 0.8;
    const H = 0.55;
    const y = 0.6;
    B.push(kotak(W, H, 0.035, [0, y, 0], '#efe8da', undefined, 0.008));
    for (const s of [-1, 1]) {
      B.push(pipa([[s * 0.33, 0.005, 0.1], [s * 0.31, 0.5, 0.0], [s * 0.3, 0.93, -0.05]], 0.012, '#b09050', 6));
      B.push(pipa([[s * 0.33, 0.005, -0.24], [s * 0.31, 0.5, -0.1], [s * 0.3, 0.9, -0.03]], 0.011, '#9a7c44', 6));
    }
    B.push(pipa([[-0.32, 0.22, 0.05], [0, 0.22, 0.05], [0.32, 0.22, 0.05]], 0.01, '#b09050', 4));
    // Bunga rapat di tepi, rimbun di empat sudut dan mahkotanya.
    const warna = tulisan[n] !== 'bungaA' ? ['#f4ecd8', '#ffd45e', '#5f9fd0', '#f7a84e'] : ['#f7a8bc', '#e85a80', '#fbe9d6', '#f0b040'];
    const bunga = (x, yy, q, z = 0.028) => {
      const w = warna[Math.floor(rnd() * warna.length)];
      B.push(paint(rapi.clone().scale(q, q, q * 0.62).translate(x, yy, z), w));
      // Kelopak dalam sewarna, sedikit lebih tua: krisan, bukan bunga matahari.
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + rnd();
        B.push(paint(kelopak.clone().rotateZ(a).scale(q, q, q).translate(x + Math.cos(a) * q * 0.3, yy + Math.sin(a) * q * 0.3, z + q * 0.42), tua(w, 0.82 + 0.1 * k)));
      }
    };
    const daun = (x, yy) => B.push(paint(new THREE.SphereGeometry(0.03, 6, 4).scale(0.45, 1.25, 0.2).rotateZ(rnd() * 6.3).translate(x, yy, 0.016), rnd() > 0.5 ? '#3f6a34' : '#557f3c'));
    for (let i = 0; i < 26; i++) for (const s of [-1, 1]) bunga(-W / 2 + (W * (i + 0.5)) / 26 + (rnd() - 0.5) * 0.008, y + s * (H / 2 - 0.004), 0.018 + 0.006 * rnd());
    for (let i = 0; i < 17; i++) for (const s of [-1, 1]) bunga(s * (W / 2 - 0.004), y - H / 2 + (H * (i + 0.5)) / 17, 0.018 + 0.006 * rnd());
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i < 9; i++) {
      const a = rnd() * 6.3;
      const d = 0.06 * Math.sqrt(rnd());
      const X = s * (W / 2 - 0.02) + Math.cos(a) * d;
      const Y = y + t * (H / 2 - 0.02) + Math.sin(a) * d;
      bunga(X, Y, 0.022 + 0.009 * rnd(), 0.035);
      if (i % 2) daun(X + Math.cos(a) * 0.04, Y + Math.sin(a) * 0.04);
    }
    for (let i = 0; i < 24; i++) {
      const u = rnd() * 2 - 1;
      const X = u * 0.2;
      const Y = y + H / 2 + 0.085 * (1 - u * u) * Math.sqrt(rnd());
      bunga(X, Y, 0.024 + 0.01 * rnd(), 0.02);
      if (i % 2) daun(X * 1.25, Y + 0.02);
    }
    badan.push(...pindah(B, P));
    gambar.push(cetak(tulisan[n], W - 0.05, H - 0.04, [0, y, 0.0195]).rotateY(P.r).translate(P.x, P.y ?? 0, P.z));
  });
  return { badan: mergeGeometries(badan), gambar: mergeGeometries(gambar) };
}

// ------------------------------------------------------------ kaki lima dan motor

function kakiLima() {
  const B = [];
  const BIRU = '#2f6f9c';
  const KAYU = '#a5713e';
  // Badan gerobak, laci, dan papan pijak.
  B.push(kotak(0.7, 0.25, 0.32, [0, 0.265, 0], BIRU, undefined, 0.01));
  B.push(kotak(0.74, 0.024, 0.37, [0, 0.402, 0.005], '#c9ced2', undefined, 0.006));
  for (const x of [-0.17, 0.17]) {
    B.push(kotak(0.3, 0.17, 0.012, [x, 0.265, -0.162], '#e9dcbc', undefined, 0.004));
    B.push(bola(0.01, [x + 0.1, 0.265, -0.172], '#30343a'));
  }
  for (const y of [0.15, 0.38]) B.push(kotak(0.71, 0.018, 0.33, [0, y, 0], '#f3e6c4', undefined, 0.004));
  // Roda berjari-jari dan kaki penyangga.
  for (const s of [-1, 1]) {
    B.push(cincin(0.12, 0.014, [0.14, 0.134, s * 0.19], '#1d1e20', undefined, 26));
    B.push(cincin(0.104, 0.006, [0.14, 0.134, s * 0.19], '#b8bcc0', undefined, 24));
    B.push(silinder(0.018, 0.018, 0.035, [0.14, 0.134, s * 0.19], '#8a9096', [Math.PI / 2, 0, 0], 10));
    for (let i = 0; i < 6; i++) B.push(paint(new THREE.CylinderGeometry(0.003, 0.003, 0.208, 4).rotateZ((i * Math.PI) / 6).translate(0.14, 0.134, s * 0.19), '#b8bcc0'));
    B.push(kotak(0.026, 0.15, 0.026, [-0.28, 0.075, s * 0.12], KAYU, undefined, 0.004));
    B.push(pipa([[-0.34, 0.35, s * 0.12], [-0.43, 0.37, s * 0.12], [-0.5, 0.38, s * 0.12]], 0.011, KAYU, 5));
    for (const x of [-0.335, 0.335]) B.push(kotak(0.022, 0.51, 0.022, [x, 0.665, s * 0.145], '#f3e6c4', undefined, 0.004));
  }
  B.push(silinder(0.011, 0.011, 0.26, [-0.5, 0.38, 0], KAYU, [Math.PI / 2, 0, 0], 8));
  B.push(silinder(0.008, 0.008, 0.39, [0.14, 0.134, 0], '#5a6066', [Math.PI / 2, 0, 0], 8));
  // Atap seng bergelombang dan papan namanya.
  for (let i = 0; i < 13; i++) B.push(silinder(0.036, 0.036, 0.52, [-0.384 + i * 0.064, 0.955 - Math.abs(i - 6) * 0.003, 0.0], i % 2 ? '#b3261e' : '#f3e6c4', [Math.PI / 2 + 0.05, 0, 0], 12));
  B.push(kotak(0.7, 0.13, 0.014, [0, 0.815, 0.176], '#8a1d18', undefined, 0.004));
  // Lemari kaca: rangka, rak, mi kuning, sawi, bakso.
  for (const x of [-0.31, 0.03]) for (const z of [0.0, 0.13]) B.push(kotak(0.01, 0.3, 0.01, [x, 0.562, z], '#d4d8dc', undefined, 0.002));
  for (const y of [0.42, 0.56, 0.712]) B.push(kotak(0.35, 0.008, 0.14, [-0.14, y, 0.065], '#d4d8dc', undefined, 0.002));
  for (let i = 0; i < 6; i++) B.push(bola(0.033, [-0.27 + i * 0.053, 0.588, 0.05 + 0.03 * (i % 2)], i % 3 ? '#efc65a' : '#e6b84a', [1, 0.72, 1], 10));
  for (let i = 0; i < 18; i++) B.push(bola(0.017, [-0.28 + (i % 6) * 0.036, 0.44 + (i > 11 ? 0.024 : 0), 0.035 + 0.036 * (Math.floor(i / 6) % 2)], i % 4 ? '#a58a76' : '#94786a', undefined, 8));
  for (let i = 0; i < 7; i++) B.push(bola(0.03, [-0.045 + 0.012 * (i % 3), 0.442 + 0.008 * i, 0.04 + 0.014 * (i % 4)], i % 2 ? '#5f9440' : '#86b058', [0.7, 0.3, 1.1], 8));
  // Dandang, tutup, sendok sayur, mangkuk, botol saus.
  B.push(silinder(0.085, 0.08, 0.15, [0.2, 0.49, -0.02], '#c3c8cc', undefined, 24));
  B.push(cincin(0.086, 0.006, [0.2, 0.565, -0.02], '#e2e6e8', [Math.PI / 2, 0, 0], 26));
  B.push(silinder(0.079, 0.079, 0.006, [0.2, 0.556, -0.02], '#b98a54', undefined, 22));
  for (let i = 0; i < 6; i++) B.push(bola(0.016, [0.2 + 0.045 * Math.sin(i * 1.9), 0.56, -0.02 + 0.045 * Math.cos(i * 1.9)], '#94786a', undefined, 8));
  B.push(pipa([[0.24, 0.55, 0.0], [0.27, 0.62, 0.03], [0.3, 0.7, 0.05]], 0.005, '#d8dcde', 5));
  for (let i = 0; i < 5; i++) B.push(paint(new THREE.CylinderGeometry(0.045, 0.024, 0.026, 18, 1, true).translate(0.27, 0.43 + i * 0.012, 0.12), i % 2 ? '#f4f2ea' : '#dfe8f0'));
  B.push(silinder(0.043, 0.04, 0.004, [0.27, 0.486, 0.12], '#f4f2ea', undefined, 18));
  [['#7a1c14', 0.13], ['#2a1a12', 0.085], ['#e0a02a', 0.04]].forEach(([w, x], i) => {
    B.push(silinder(0.013, 0.015, 0.07, [x + 0.03, 0.449, 0.15 - i * 0.004], w, undefined, 10));
    B.push(silinder(0.004, 0.009, 0.024, [x + 0.03, 0.496, 0.15 - i * 0.004], '#f4f2ea', undefined, 8));
  });
  // Lampu gantung (bohlamnya mesh tersendiri).
  B.push(pipa([[-0.02, 0.88, 0.1], [-0.02, 0.82, 0.12], [-0.02, 0.77, 0.12]], 0.004, '#1d1e20', 5));
  const kursi = [];
  for (const [x, z, w] of GEROBAK.kursi) {
    kursi.push(kotak(0.15, 0.014, 0.15, [x, 0.18, z], w, undefined, 0.006));
    for (const a of [-1, 1]) for (const b of [-1, 1]) kursi.push(pipa([[x + a * 0.062, 0.176, z + b * 0.062], [x + a * 0.072, 0.09, z + b * 0.072], [x + a * 0.08, 0.003, z + b * 0.08]], 0.009, w, 3));
    for (const a of [-1, 1]) {
      kursi.push(kotak(0.13, 0.035, 0.008, [x, 0.157, z + a * 0.066], w, undefined, 0.003));
      kursi.push(kotak(0.008, 0.035, 0.13, [x + a * 0.066, 0.157, z], w, undefined, 0.003));
    }
  }
  // Meja lipat kecil di depan kursi merah.
  const [mx, mz] = GEROBAK.meja;
  kursi.push(kotak(0.32, 0.014, 0.32, [mx, 0.3, mz], '#e8e4d8', undefined, 0.005), kotak(0.29, 0.03, 0.29, [mx, 0.279, mz], '#8a9096', undefined, 0.005));
  for (const a of [-1, 1]) for (const b of [-1, 1]) kursi.push(pipa([[mx + a * 0.12, 0.285, mz + b * 0.12], [mx + a * 0.13, 0.15, mz + b * 0.13], [mx + a * 0.14, 0.004, mz + b * 0.14]], 0.008, '#6a7078', 3));
  const gambar = [cetak('gerobak', 0.68, 0.115, [0, 0.815, 0.1845]), cetak('samping', 0.26, 0.2, [-0.18, 0.268, 0.163])];
  return {
    badan: mergeGeometries([...pindah(B, GEROBAK), ...kursi]),
    gambar: mergeGeometries(gambar.map((g) => g.rotateY(GEROBAK.r).translate(GEROBAK.x, 0, GEROBAK.z))),
    bohlam: new THREE.SphereGeometry(0.02, 12, 9).translate(-0.02, 0.752, 0.12).rotateY(GEROBAK.r).translate(GEROBAK.x, 0, GEROBAK.z),
  };
}

/** Motor bebek, muka di +z. */
function motorBebek({ cat, helm }) {
  const B = [];
  const G = '#1c1d20';
  for (const z of [-0.265, 0.27]) {
    B.push(cincin(0.108, 0.021, [0, 0.129, z], G, [0, Math.PI / 2, 0], 26));
    B.push(cincin(0.09, 0.008, [0, 0.129, z], '#c0c4c8', [0, Math.PI / 2, 0], 24));
    B.push(silinder(0.022, 0.022, 0.05, [0, 0.129, z], '#8a9096', [0, 0, Math.PI / 2], 12));
    for (let i = 0; i < 5; i++) B.push(paint(new THREE.CylinderGeometry(0.0045, 0.0045, 0.176, 5).rotateX((i * Math.PI) / 5).translate(0, 0.129, z), '#c0c4c8'));
  }
  const spatbor = (z, a0, a1, w) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = a0 + ((a1 - a0) * i) / 6;
      pts.push(V(0, 0.129 + Math.cos(a) * 0.142, z + Math.sin(a) * 0.142));
    }
    return paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.022, 8, false).scale(1.25, 1, 1), w);
  };
  B.push(spatbor(0.27, -1.0, 0.95, cat), spatbor(-0.265, -1.5, 0.5, G));
  // Garpu depan, sayap, badan, mesin, knalpot.
  for (const s of [-1, 1]) {
    B.push(pipa([[s * 0.034, 0.129, 0.272], [s * 0.034, 0.27, 0.225], [s * 0.026, 0.42, 0.17]], 0.01, '#a8adb2', 6));
    B.push(pipa([[s * 0.036, 0.129, -0.265], [s * 0.05, 0.2, -0.235], [s * 0.052, 0.28, -0.19]], 0.011, '#30343a', 5));
    B.push(paint(new THREE.SphereGeometry(1, 12, 9).scale(0.022, 0.13, 0.062).rotateX(-0.32).translate(s * 0.062, 0.265, 0.155), cat));
    B.push(paint(new THREE.SphereGeometry(1, 14, 9).scale(0.03, 0.05, 0.165).rotateX(0.16).translate(s * 0.045, 0.3, -0.165), cat));
    B.push(silinder(0.009, 0.009, 0.075, [s * 0.085, 0.13, 0.03], G, [0, 0, Math.PI / 2], 8));
    B.push(bola(0.015, [s * 0.075, 0.405, 0.2], '#f0a030', undefined, 8));
  }
  B.push(paint(new THREE.SphereGeometry(1, 14, 10).scale(0.05, 0.15, 0.038).rotateX(-0.32).translate(0, 0.32, 0.178), cat));
  B.push(pipa([[0, 0.3, 0.16], [0, 0.215, 0.09], [0, 0.205, 0.0], [0, 0.265, -0.1]], 0.034, G, 10));
  B.push(kotak(0.085, 0.09, 0.13, [0, 0.145, 0.02], '#8c9298', undefined, 0.02));
  B.push(silinder(0.034, 0.034, 0.1, [0, 0.15, 0.09], '#767c82', [Math.PI / 2, 0, 0], 12));
  B.push(pipa([[0.05, 0.125, 0.06], [0.07, 0.085, -0.04], [0.075, 0.11, -0.16]], 0.011, '#9aa0a6', 8));
  B.push(silinder(0.021, 0.025, 0.2, [0.078, 0.135, -0.25], '#3a3d42', [Math.PI / 2 - 0.12, 0, 0], 14));
  // Jok dua orang, pegangan belakang, lampu.
  B.push(kotak(0.115, 0.048, 0.36, [0, 0.36, -0.15], '#222327', [0.05, 0, 0], 0.022));
  B.push(pipa([[-0.052, 0.355, -0.27], [-0.045, 0.375, -0.375], [0.045, 0.375, -0.375], [0.052, 0.355, -0.27]], 0.008, '#c0c4c8', 10));
  B.push(kotak(0.07, 0.034, 0.03, [0, 0.325, -0.335], '#b3201c', undefined, 0.01));
  B.push(kotak(0.09, 0.05, 0.006, [0, 0.262, -0.385], '#17181a', [0.2, 0, 0], 0.003));
  // Setang, lampu depan, spion.
  B.push(bola(0.052, [0, 0.445, 0.172], cat, [1.15, 0.85, 0.95], 14));
  B.push(bola(0.036, [0, 0.445, 0.196], '#f2f4ee', [1.1, 0.85, 0.75], 12));
  B.push(pipa([[-0.155, 0.468, 0.105], [-0.08, 0.478, 0.15], [0.08, 0.478, 0.15], [0.155, 0.468, 0.105]], 0.008, '#a8adb2', 12));
  for (const s of [-1, 1]) {
    B.push(silinder(0.013, 0.013, 0.05, [s * 0.158, 0.467, 0.104], G, [0, 0, Math.PI / 2], 10));
    B.push(pipa([[s * 0.1, 0.476, 0.142], [s * 0.115, 0.53, 0.14], [s * 0.125, 0.565, 0.135]], 0.004, G, 5));
    B.push(paint(new THREE.SphereGeometry(1, 12, 8).scale(0.028, 0.019, 0.008).translate(s * 0.13, 0.575, 0.134), G));
  }
  // Helm di atas jok dan standar samping.
  B.push(paint(new THREE.SphereGeometry(0.062, 18, 12, 0, Math.PI * 2, 0, 1.95).translate(0, 0.435, -0.07), helm));
  B.push(paint(new THREE.SphereGeometry(0.0635, 14, 6, 0.75, 1.65, 1.15, 0.55).translate(0, 0.435, -0.07), '#22262c'));
  B.push(pipa([[-0.03, 0.14, 0.0], [-0.075, 0.07, -0.02], [-0.11, 0.006, -0.03]], 0.007, '#5a6066', 4));
  return B.map((g) => g.rotateZ(0.09).translate(0.01, 0, 0));
}

// ------------------------------------------------------------ rakitan

export function SetTunas({ night, studio, rotStudio, skalaStudio, pendar, children }) {
  const S = useMemo(() => {
    const aula = isiAula();
    const lantai = isiLantai();
    const bunga = karanganBunga(BUNGA_PAPAN, ['bungaB']);
    const lima = kakiLima();
    const motor = mergeGeometries(MOTOR.flatMap((m) => pindah(motorBebek(m), m)));
    const map = gambarSet();
    return {
      aula, lantai, bunga, lima, motor, map,
      badan: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }),
      kilap: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.12, side: THREE.DoubleSide }),
      cetak: new THREE.MeshStandardMaterial({ map, roughness: 0.7 }),
      bohlam: new THREE.MeshStandardMaterial({ color: '#fff2d8', emissive: '#ffcf86', roughness: 0.4 }),
    };
  }, []);
  useEffect(() => () => {
    for (const g of [S.aula.badan, S.aula.gambar, S.lantai.datar, S.lantai.tegak, S.bunga.badan, S.bunga.gambar, S.lima.badan, S.lima.gambar, S.lima.bohlam, S.motor]) g.dispose();
    for (const m of [S.badan, S.kilap, S.cetak, S.bohlam]) m.dispose();
    S.map?.dispose();
  }, [S]);
  S.bohlam.emissiveIntensity = 0.15 + 2.6 * night;
  return (
    <>
      <group position={[studio[0], 0, studio[1]]} rotation={[0, rotStudio, 0]} scale={skalaStudio}>
        <mesh geometry={S.aula.badan} material={S.badan} castShadow receiveShadow userData={LEWAT} />
        <mesh geometry={S.aula.gambar} material={S.cetak} userData={LEWAT} />
        {/* Cahaya lampu panel di lantai dan cermin waktu malam. */}
        {night > 0.05 && [[0, 0.1155, -0.03, -Math.PI / 2, 1.7, 1.05, 0.75], [0, 0.6, -0.375, 0, 1.75, 1.2, 0.3]].map(([x, y, z, rx, w, h, o]) => (
          <mesh key={y} position={[x, y, z]} rotation={[rx, 0, 0]} userData={LEWAT}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={pendar} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={o * night} />
          </mesh>
        ))}
      </group>
      <mesh geometry={S.lantai.datar} material={S.kilap} receiveShadow userData={LEWAT} />
      <mesh geometry={S.lantai.tegak} material={S.kilap} castShadow receiveShadow />
      <mesh geometry={S.bunga.badan} material={S.badan} castShadow receiveShadow />
      <mesh geometry={S.bunga.gambar} material={S.cetak} receiveShadow userData={LEWAT} />
      <mesh geometry={S.lima.badan} material={S.badan} castShadow receiveShadow />
      <mesh geometry={S.lima.gambar} material={S.cetak} userData={LEWAT} />
      <mesh geometry={S.lima.bohlam} material={S.bohlam} userData={LEWAT} />
      <mesh geometry={S.motor} material={S.kilap} castShadow receiveShadow />
      {children(S)}
    </>
  );
}
