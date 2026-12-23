/**
 * Muka papan nama stasiun Langit Biru, Mimpi, dan Terminal Senja, digambar
 * kode di atas papan model (stasiun_pulau.py). Tekstur panggangnya terlalu
 * kasar untuk huruf sekecil itu dan bernoda gelap. Kata-katanya sama.
 */
import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { useBakedPiece } from '../../kit/BakedProps';
import { fontsReady } from './papanTeks';

const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const TINTA = '#2a2420';
const LUNAK = '#5e544a';
const UD = { walkIgnore: true, noCast: true };

// c: tengah papan di bingkai lokal stasiun; hadap ±1 = arah z.
const nama = (c, besar, kiri, kanan, catatan) => ({ c, w: 0.56, h: 0.24, hadap: 1, besar, kiri, kanan, catatan });
const polos = (c, w, h, hadap, besar) => ({ c, w, h, hadap, besar });
export const PAPAN_STASIUN = {
  langit: [
    nama([1.3, 0.7, 0.19], 'Langit Biru', 'Sorot', 'Mimpi'),
    polos([0, 1.13, -0.285], 0.56, 0.09, 1, 'STASIUN LANGIT BIRU'),
  ],
  mimpi: [
    nama([1.75, 0.7, 0.19], 'Mimpi', 'Langit Biru', 'Terminal Senja'),
    polos([0, 1.12, -0.285], 0.66, 0.1, 1, 'STASIUN MIMPI'),
  ],
  senja: [
    nama([1.2, 0.7, 0.35], 'Senja', 'Mimpi', null, 'ujung jalur'),
    polos([0, 1.18, -0.41], 0.62, 0.09, -1, 'TERMINAL SENJA'),
  ],
};
const PITA = { langit: '#6fa8dc', mimpi: '#ef8a9c', senja: '#e58a4e' };

function gambar(P, pita) {
  const k = 1100; // piksel per meter
  const W = Math.round(P.w * k);
  const H = Math.round(P.h * k);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf6ea';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const tulis = (teks, x, y, font, s, maks, warna) => {
    let n = s;
    do g.font = font(n);
    while (g.measureText(teks).width > maks && --n > 12);
    g.fillStyle = warna;
    g.fillText(teks, x, y);
  };
  const serif = (s) => `600 ${s}px ${SERIF}`;
  const sans = (s) => `600 ${s}px ${SANS}`;
  if (!('kiri' in P)) {
    tulis(P.besar, W / 2, H / 2 + 3, serif, H * 0.56, W * 0.88, TINTA);
  } else {
    g.fillStyle = pita;
    g.fillRect(0, H * 0.655, W, H * 0.05);
    tulis(P.besar, W / 2, H * 0.29, serif, H * 0.38, W * 0.88, TINTA);
    tulis(`stasiun ${P.besar.toLowerCase()}`, W / 2, H * 0.54, sans, H * 0.1, W * 0.8, LUNAK);
    const y = H * 0.855;
    const panah = (x, d) => {
      g.fillStyle = TINTA;
      g.beginPath();
      g.moveTo(x + d * 20, y);
      g.lineTo(x - d * 4, y - 14);
      g.lineTo(x - d * 4, y + 14);
      g.fill();
    };
    const s = H * 0.115;
    if (P.kiri) {
      panah(44, -1);
      g.textAlign = 'left';
      tulis(P.kiri, 74, y + 2, sans, s, W * 0.36, TINTA);
    }
    g.textAlign = 'right';
    if (P.kanan) {
      panah(W - 44, 1);
      tulis(P.kanan, W - 74, y + 2, sans, s, W * 0.36, TINTA);
    } else if (P.catatan) tulis(P.catatan, W - 28, y + 2, sans, s, W * 0.36, LUNAK);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export default function PapanStasiun({ id, piece }) {
  const ada = !!useBakedPiece(piece);
  const [tex, setTex] = useState(null);
  useEffect(() => {
    if (!ada) return undefined;
    let hidup = true;
    let isi = [];
    fontsReady.then(() => {
      if (!hidup) return;
      isi = PAPAN_STASIUN[id].map((P) => gambar(P, PITA[id]));
      setTex(isi);
    });
    return () => {
      hidup = false;
      isi.forEach((t) => t.dispose());
      setTex(null);
    };
  }, [id, ada]);
  if (!tex) return null;
  return PAPAN_STASIUN[id].map(({ c, w, h, hadap }, i) => (
    <mesh key={c.join()} position={[c[0], c[1], c[2] + hadap * 0.0225]} rotation={[0, hadap > 0 ? 0 : Math.PI, 0]} userData={UD}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex[i]} roughness={0.85} />
    </mesh>
  ));
}
