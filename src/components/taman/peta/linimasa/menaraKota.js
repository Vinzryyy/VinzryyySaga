/**
 * Menara garis langit Pulau Tunas, dibuat dari angka: tiap jendela satu panel
 * kaca (aKaca = u, v, benih, 0) dan rangkanya (pelat lantai, sirip) satu mesh
 * berwarna titik. Lantai setinggi ±0,2 satuan supaya skalanya terbaca tinggi.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const kotak = (w, h, d, x, y, z, warna) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(warna);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const SISI = [[1, 0, 0, 1], [-1, 0, 0, -1], [0, -1, 1, 0], [0, 1, -1, 0]]; // ex.x, ex.z, ez.x, ez.z

/** ruas: [[tinggi atas, lebar, dalam], ...] dari bawah; gaya: 'tirai' (kaca penuh) | 'pita' (jendela pita) | 'kisi' (beton berlubang). */
export function buatMenara({ ruas, lantai = 0.2, bay = 0.19, gaya, warna, puncak, benih }) {
  const pos = [];
  const nor = [];
  const kaca = [];
  const index = [];
  const rangka = [];
  let y0 = 0;
  let no = benih * 97;
  ruas.forEach(([y1, w, d], r) => {
    const n = Math.max(1, Math.round((y1 - y0) / lantai));
    const h = (y1 - y0) / n;
    rangka.push(kotak(w - 0.03, y1 - y0, d - 0.03, 0, (y0 + y1) / 2, 0, '#1c2126'));
    const tebal = gaya === 'tirai' ? 0.018 : gaya === 'pita' ? h * 0.42 : h * 0.3;
    const maju = gaya === 'tirai' ? 0.006 : 0.03;
    for (let i = 0; i <= n; i++) rangka.push(kotak(w + maju * 2, tebal, d + maju * 2, 0, y0 + i * h, 0, warna));
    for (const [ex, ez, nx, nz] of SISI) {
      const L = nz ? w : d;
      const o = (nz ? d : w) / 2;
      const k = Math.max(2, Math.round(L / bay));
      const b = L / k;
      const lebarSirip = gaya === 'kisi' ? b * 0.36 : gaya === 'tirai' ? 0.012 : 0.02;
      for (let i = 0; i <= k; i++) {
        if (gaya === 'pita' && i % 3) continue;
        const u = -L / 2 + i * b;
        const t = gaya === 'kisi' ? 0.05 : 0.022;
        rangka.push(kotak(nz ? lebarSirip : t, y1 - y0, nz ? t : lebarSirip, ex * u + nx * o, (y0 + y1) / 2, ez * u + nz * o, warna));
      }
      for (let i = 0; i < k; i++) {
        for (let j = 0; j < n; j++) {
          const s = (++no * 0.754877) % 1;
          const v = pos.length / 3;
          for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const u = -L / 2 + (i + a) * b;
            pos.push(ex * u + nx * (o + 0.002), y0 + (j + c) * h, ez * u + nz * (o + 0.002));
            nor.push(nx, 0, nz);
            kaca.push(a, c, s, 0);
          }
          index.push(v, v + 1, v + 2, v, v + 2, v + 3);
        }
      }
    }
    if (r < ruas.length - 1 || puncak !== 'miring') rangka.push(kotak(w + 0.05, 0.07, d + 0.05, 0, y1 + 0.02, 0, warna));
    y0 = y1;
  });
  const [H, W, DD] = ruas[ruas.length - 1];
  if (puncak === 'jarum') {
    rangka.push(kotak(W * 0.6, 0.35, DD * 0.6, 0, H + 0.2, 0, warna));
    [[0.07, 0.7, 0.7], [0.04, 0.8, 1.4], [0.018, 0.9, 2.2]].forEach(([w, h, y]) => rangka.push(kotak(w, h, w, 0, H + y, 0, '#a9afb3')));
  } else if (puncak === 'mahkota') {
    for (const [ex, ez, nx, nz] of SISI) {
      const L = nz ? W : DD;
      const o = (nz ? DD : W) / 2 - 0.02;
      for (let i = 0; i <= 8; i++) {
        const u = -L / 2 + (L * i) / 8;
        rangka.push(kotak(0.03, 0.5, 0.03, ex * u + nx * o, H + 0.3, ez * u + nz * o, warna));
      }
      rangka.push(kotak(nz ? L : 0.04, 0.04, nz ? 0.04 : L, nx * o, H + 0.54, nz * o, warna));
    }
    rangka.push(kotak(W * 0.5, 0.3, DD * 0.5, 0, H + 0.18, 0, '#8d9194'));
  } else {
    rangka.push(kotak(W * 0.35, 0.2, DD * 0.4, -W * 0.15, H + 0.14, 0, '#8d9194'), kotak(W * 0.2, 0.14, DD * 0.25, W * 0.24, H + 0.11, DD * 0.12, '#a5a8a8'), kotak(0.015, 0.6, 0.015, W * 0.3, H + 0.34, -DD * 0.3, '#777'));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aKaca', new THREE.Float32BufferAttribute(kaca, 4));
  g.setIndex(index);
  const R = mergeGeometries(rangka);
  rangka.forEach((x) => x.dispose());
  return { kaca: g, rangka: R };
}

export const JENIS = {
  jarum: { ruas: [[6.2, 1.5, 1.4], [9.4, 1.2, 1.1], [11.4, 0.85, 0.8]], gaya: 'tirai', warna: '#b9bec0', puncak: 'jarum', benih: 1 },
  kotak: { ruas: [[8.2, 1.7, 1.15]], gaya: 'pita', warna: '#b3aea3', puncak: 'datar', benih: 2 },
  kisi: { ruas: [[9.6, 1.25, 1.25]], gaya: 'kisi', warna: '#cbc6ba', puncak: 'mahkota', benih: 3 },
  lebar: { ruas: [[1.2, 2.5, 1.7], [6.4, 1.9, 1.2]], gaya: 'kisi', warna: '#a8a096', puncak: 'datar', benih: 4 },
  kaca: { ruas: [[7.8, 1.2, 1.2], [8.8, 0.95, 0.95]], gaya: 'tirai', warna: '#6f7a80', puncak: 'mahkota', benih: 5 },
};
