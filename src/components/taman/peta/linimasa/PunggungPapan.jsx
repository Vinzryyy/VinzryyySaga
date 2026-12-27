/**
 * Lukisan di punggung papan poster, papan jadwal, papan nama
 * (penanda.py), dan papan konser (kisah_eli.py). Dari sisi
 * rel punggungnya terlihat lebih dulu, dan modelnya kayu polos. Satu motif
 * per pulau, tanpa tulisan. Semua papan satu gambar dan satu geometri.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityY } from '../tanah';
import { KONSER, KONSER_AKHIR } from './konser';
import { LINIMASA, landY } from './layout';
import { PAPAN_NAMA } from './namaStasiun';
import { PAPAN_KOTA } from './papanKota';

export const MOTIF = ['bandung', 'tunas', 'sorot', 'langit', 'mimpi', 'senja'];
const KOLOM = 3;
const BARIS = 2;
// Muka belakang papan di bingkai lokal penanda (penanda.py).
export const PUNGGUNG = {
  poster: { w: 0.48, h: 0.36, y: 0.5, z: -0.0145 },
  jadwal: { w: 0.42, h: 0.315, y: 0.56, z: -0.017 },
  konser: { w: 0.62, h: 0.465, y: 0.62, z: -0.018 }, // PapanKonser, kisah_eli.py
};
const W = 512;
const H = 384;
const UD = { walkIgnore: true, noCast: true };

const LATAR = {
  bandung: ['#bfe3e6', '#f4f0d0'],
  tunas: ['#cfeaf2', '#eef6d6'],
  sorot: ['#6b5aa8', '#f3a9b8'],
  langit: ['#6fb7e6', '#d9f0fa'],
  mimpi: ['#ffc9a8', '#fff0cf'],
  senja: ['#f58f6c', '#ffdc9a'],
};

function bunga(g, x, y, r, warna = '#fff4f0', tengah = '#f0a83c') {
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    g.fillStyle = warna;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, r * 0.42, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = tengah;
  g.beginPath();
  g.arc(x, y, r * 0.26, 0, Math.PI * 2);
  g.fill();
}

function awan(g, x, y, s) {
  g.fillStyle = '#ffffff';
  g.beginPath();
  for (const [dx, dy, r] of [[-34, 6, 20], [-10, -8, 28], [22, -2, 24], [44, 8, 16]]) {
    g.moveTo(x + dx * s + r * s, y + dy * s);
    g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  }
  g.fill();
  g.fillRect(x - 40 * s, y + 6 * s, 90 * s, 18 * s);
}

function bukit(g, y, tinggi, warna, fase) {
  g.fillStyle = warna;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, y - Math.sin(x / 95 + fase) * tinggi);
  g.lineTo(W, H);
  g.fill();
}

const LUKIS = {
  // Gunung dan kebun teh berundak.
  bandung(g) {
    awan(g, 130, 92, 0.9);
    g.fillStyle = '#7fb0b4';
    g.beginPath();
    g.moveTo(40, 280);
    g.lineTo(190, 150);
    g.lineTo(262, 150);
    g.lineTo(330, 206);
    g.lineTo(400, 164);
    g.lineTo(512, 280);
    g.fill();
    ['#a6cf7c', '#86b95c', '#6aa24a', '#548a3c'].forEach((w, i) => bukit(g, 258 + i * 32, 12, w, i * 1.3));
  },
  // Tiga tunas di atas bukit pagi.
  tunas(g) {
    g.fillStyle = '#ffd97a';
    g.beginPath();
    g.arc(390, 104, 44, 0, Math.PI * 2);
    g.fill();
    bukit(g, 270, 22, '#a9d07a', 0.4);
    bukit(g, 318, 16, '#7fb556', 2.1);
    for (const [x, y, s] of [[130, 300, 0.9], [256, 306, 1.35], [372, 312, 0.75]]) {
      g.strokeStyle = '#4c8a3c';
      g.lineWidth = 11 * s;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x - 6 * s, y - 50 * s, x, y - 96 * s);
      g.stroke();
      g.fillStyle = '#69ab4a';
      for (const d of [-1, 1]) {
        g.beginPath();
        g.ellipse(x + d * 34 * s, y - 112 * s, 38 * s, 18 * s, d * -0.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  // Dua sorot lampu bertemu pada satu bunga.
  sorot(g) {
    for (const [x, d] of [[40, 1], [W - 40, -1]]) {
      const t = g.createLinearGradient(x, 20, 256, 250);
      t.addColorStop(0, 'rgba(255,244,200,0.9)');
      t.addColorStop(1, 'rgba(255,244,200,0.12)');
      g.fillStyle = t;
      g.beginPath();
      g.moveTo(x, 10);
      g.lineTo(256 - d * 92, 318);
      g.lineTo(256 + d * 92, 318);
      g.fill();
    }
    g.fillStyle = '#4d3f82';
    g.fillRect(0, 316, W, H - 316);
    g.fillStyle = '#fff0c8';
    g.beginPath();
    g.ellipse(256, 320, 112, 20, 0, 0, Math.PI * 2);
    g.fill();
    bunga(g, 256, 218, 84, '#fff6f2');
  },
  // Mercusuar, awan, dan pesawat kertas.
  langit(g) {
    awan(g, 120, 96, 1.15);
    awan(g, 392, 70, 0.8);
    g.fillStyle = '#3f8fc6';
    g.fillRect(0, 292, W, H - 292);
    g.fillStyle = '#8cc9ea';
    for (let i = 0; i < 7; i++) g.fillRect(20 + ((i * 151) % 440), 306 + (i % 4) * 18, 54, 5);
    bukit(g, 340, 10, '#86b95c', 1.2);
    g.fillStyle = '#fbf6ea';
    g.beginPath();
    g.moveTo(352, 338);
    g.lineTo(366, 172);
    g.lineTo(414, 172);
    g.lineTo(428, 338);
    g.fill();
    g.fillStyle = '#4f8fc4';
    g.fillRect(362, 226, 56, 26);
    g.fillRect(357, 284, 66, 26);
    g.fillStyle = '#ffd97a';
    g.fillRect(372, 142, 36, 30);
    g.fillStyle = '#376c9c';
    g.beginPath();
    g.moveTo(358, 144);
    g.lineTo(390, 108);
    g.lineTo(422, 144);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(276, 150);
    g.lineTo(150, 196);
    g.lineTo(196, 214);
    g.fill();
    g.fillStyle = '#dbe7f0';
    g.beginPath();
    g.moveTo(276, 150);
    g.lineTo(196, 214);
    g.lineTo(212, 248);
    g.fill();
  },
  // Dahan aprikot yang sedang mekar.
  mimpi(g) {
    g.strokeStyle = '#7a4a34';
    g.lineCap = 'round';
    for (const [lw, p] of [[18, [-10, 300, 160, 250, 330, 150]], [11, [150, 246, 230, 260, 330, 286]], [9, [250, 200, 300, 120, 400, 92]]]) {
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(...p.slice(2));
      g.stroke();
    }
    for (const [x, y, r] of [[330, 148, 46], [404, 90, 38], [336, 288, 42], [214, 216, 38], [120, 258, 30], [262, 118, 24]]) bunga(g, x, y, r, r > 40 ? '#fff6f2' : '#f7b3bd');
    g.fillStyle = '#f7b3bd';
    for (const [x, y] of [[430, 210], [458, 300], [90, 340], [400, 344]]) {
      g.beginPath();
      g.ellipse(x, y, 12, 7, 0.6, 0, Math.PI * 2);
      g.fill();
    }
  },
  // Matahari turun ke laut.
  senja(g) {
    g.fillStyle = '#fff1c4';
    g.beginPath();
    g.arc(256, 236, 78, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c4607a';
    g.fillRect(0, 238, W, H - 238);
    g.fillStyle = '#ffd9a0';
    for (let i = 0; i < 5; i++) g.fillRect(256 - (70 - i * 11), 252 + i * 20, 2 * (70 - i * 11), 7);
  },
};

function gambarAtlas() {
  const c = document.createElement('canvas');
  c.width = W * KOLOM;
  c.height = H * BARIS;
  const g = c.getContext('2d');
  MOTIF.forEach((id, i) => {
    g.save();
    g.translate((i % KOLOM) * W, Math.floor(i / KOLOM) * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    const t = g.createLinearGradient(0, 0, 0, H);
    t.addColorStop(0, LATAR[id][0]);
    t.addColorStop(1, LATAR[id][1]);
    g.fillStyle = t;
    g.fillRect(0, 0, W, H);
    LUKIS[id](g);
    g.strokeStyle = '#fbf3e2';
    g.lineWidth = 36;
    g.strokeRect(0, 0, W, H);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const tanahY = (x, z) => Math.max(landY(x, z) ?? -9, cityY(x, z)); // sama dengan JalanKonser.jsx
const konser = (K, island) => ({ ...K, kind: 'konser', island, y: tanahY(K.x, K.z) });

/** Semua papan berpunggung polos di peta. */
export const PAPAN = [
  ...LINIMASA.moments,
  ...PAPAN_NAMA.map((P) => ({ ...P, kind: 'poster', island: P.id === 'nama-senja' ? 'senja' : P.island })),
  ...KONSER.map((K) => konser(K, K.pulau)),
  konser(KONSER_AKHIR, 'senja'),
  konser(PAPAN_KOTA, 'mimpi'), // pulau utama: dahan aprikot, pohon kota ini
];

/** Bidang lukisan satu papan di bingkai dunia, atau null (patok batu). */
export function bidangPunggung(m) {
  const P = PUNGGUNG[m.kind];
  const i = MOTIF.indexOf(m.island);
  if (!P || i < 0) return null;
  const geo = new THREE.PlaneGeometry(P.w, P.h);
  const uv = geo.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % KOLOM) + uv.getX(k)) / KOLOM, (BARIS - 1 - Math.floor(i / KOLOM) + uv.getY(k)) / BARIS);
  geo.rotateY(Math.PI);
  geo.translate(0, P.y, P.z);
  geo.rotateY(m.rotY);
  geo.translate(m.x, m.y ?? 0, m.z);
  return geo;
}

export default function PunggungPapan() {
  const [geo, tex] = useMemo(() => {
    const satu = PAPAN.map(bidangPunggung).filter(Boolean);
    const semua = mergeGeometries(satu);
    satu.forEach((g) => g.dispose());
    return [semua, gambarAtlas()];
  }, []);
  useEffect(() => () => { geo.dispose(); tex.dispose(); }, [geo, tex]);
  return (
    <mesh geometry={geo} userData={UD}>
      <meshStandardMaterial map={tex} roughness={0.9} />
    </mesh>
  );
}
