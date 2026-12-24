/**
 * Tumbuhan yang mendekati aslinya untuk Pulau Bandung, Langit Biru, dan Mimpi:
 * jakaranda (PohonUngu), tabebuya (PohonMerah), pinus berjarum, perdu, teh,
 * bunga taman, dan rumput halus. Menggantikan model kertas lipat dari
 * pulau-bandung-alam dengan nama dan letak yang sama; batunya tetap dari sana.
 *
 * Semua bentuk dibuat dari angka (tumbuhanKota.js) dan gambarnya dilukis di
 * canvas, jadi tidak ada berkas baru untuk diunduh. Geometri dan bahannya satu
 * set untuk semua pulau.
 */
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { withNatureDetail } from '../../kit/natureDetail';
import { makeRng } from '../../kit/rng';
import { bahanDaun, bahanTumbuhan, daun, hijau, lukis, majukanAngin, perdu, pohonPeneduh, rumpunRumput } from './tumbuhanKota';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };

// ------------------------------------------------------------ gambar

/** Bunga berkelopak lima, sedikit miring. */
function kembang(g, x, y, r, a, warna, pusat) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(1, 0.72 + 0.28 * Math.abs(Math.cos(a * 3)));
  g.fillStyle = warna;
  for (let k = 0; k < 5; k++) {
    g.rotate(Math.PI * 0.4);
    g.beginPath();
    g.ellipse(0, -r * 0.58, r * 0.4, r * 0.52, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = pusat;
  g.beginPath();
  g.arc(0, 0, r * 0.2, 0, 7);
  g.fill();
  g.restore();
}
/** Dahan berbunga lebat; `h`, `s`, `l` warna bunganya. */
const gambarKembang = (benih, h, s, l, pusat) => () =>
  lukis(512, 512, (g) => {
    const rnd = makeRng(benih);
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * 6.283 + rnd() * 0.4;
      const L = 140 + rnd() * 85;
      g.strokeStyle = '#4a3b30';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(256, 256);
      g.lineTo(256 + Math.cos(a) * L, 256 + Math.sin(a) * L);
      g.stroke();
      for (let i = 2; i < 6; i++) if (rnd() < 0.45) daun(g, 256 + (Math.cos(a) * L * i) / 5, 256 + (Math.sin(a) * L * i) / 5, rnd() * 6.283, 34 + rnd() * 16, 9, hijau(rnd, 88, 30, 32));
      // Tandan bunga: yang di belakang lebih gelap.
      for (let i = 0; i < 26; i++) {
        const t = 0.12 + (0.88 * i) / 25;
        const q = 34 * (1.1 - 0.4 * t);
        const terang = (rnd() - 0.5) * 16 + (i % 3) * 4 - 5;
        kembang(g, 256 + Math.cos(a) * L * t + (rnd() - 0.5) * q * 2, 256 + Math.sin(a) * L * t + (rnd() - 0.5) * q * 2, 12 + rnd() * 6, rnd() * 6.283, `hsl(${h + (rnd() - 0.5) * 14} ${s + (rnd() - 0.5) * 12}% ${l + terang}%)`, pusat);
      }
    }
  });
/** Ranting pinus: jarum rapat ke depan, tegak (v 0..1). */
const gambarPinus = () =>
  lukis(256, 512, (g) => {
    const rnd = makeRng(61);
    g.lineCap = 'round';
    const sikat = (x0, y0, x1, y1, n, p) => {
      g.strokeStyle = '#4d3d2b';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      const a = Math.atan2(y1 - y0, x1 - x0);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        for (const s of [-1, 1]) {
          const b = a + s * (0.95 - 0.45 * t) + (rnd() - 0.5) * 0.35;
          const q = p * (0.75 + rnd() * 0.45);
          const x = x0 + (x1 - x0) * t;
          const y = y0 + (y1 - y0) * t;
          g.strokeStyle = hijau(rnd, 128, 22, 19 + 12 * t);
          g.lineWidth = 2.6;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q);
          g.stroke();
        }
      }
    };
    sikat(128, 508, 128, 40, 120, 40);
    for (let i = 0; i < 9; i++) {
      const y = 460 - i * 44;
      const L = 104 * (1 - i / 13);
      for (const s of [-1, 1]) sikat(128, y, 128 + s * L, y - L * 0.62, 40, 30);
    }
  });

/** Atlas bunga taman: 4 kolom warna; atas = kuntum dari atas, bawah = tangkai berdaun. */
const WARNA_BUNGA = { BungaR: [348, 68, 50, '#e8b93a'], BungaY: [44, 88, 54, '#6b3d18'], BungaW: [48, 30, 92, '#e2a928'], BungaV: [270, 46, 60, '#f0d468'] };
const KOLOM = Object.keys(WARNA_BUNGA);
const gambarBunga = () =>
  lukis(1024, 512, (g) => {
    const rnd = makeRng(88);
    KOLOM.forEach((n, k) => {
      const [h, s, l, pusat] = WARNA_BUNGA[n];
      const cx = k * 256 + 128;
      const helai = n === 'BungaV' ? 6 : n === 'BungaR' ? 8 : 13;
      for (const lapis of [1, 0.78]) {
        for (let i = 0; i < helai; i++) {
          g.save();
          g.translate(cx, 128);
          g.rotate(((i + (lapis < 1 ? 0.5 : 0)) / helai) * 6.283 + (rnd() - 0.5) * 0.12);
          const w = g.createLinearGradient(0, 0, 0, -112 * lapis);
          w.addColorStop(0, `hsl(${h} ${s}% ${l * 0.6}%)`);
          w.addColorStop(0.45, `hsl(${h} ${s}% ${l * 0.94}%)`);
          w.addColorStop(1, `hsl(${h + 6} ${s}% ${Math.min(97, l * 1.12)}%)`);
          g.fillStyle = w;
          g.beginPath();
          g.ellipse(0, -62 * lapis, (190 / helai) * (helai > 9 ? 1.05 : 1.25), 52 * lapis, 0, 0, 7);
          g.fill();
          g.strokeStyle = `hsl(${h} ${s}% ${l * 0.7}% / .35)`;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(0, -20);
          g.lineTo(0, -104 * lapis);
          g.stroke();
          g.restore();
        }
      }
      g.fillStyle = pusat;
      g.beginPath();
      g.arc(cx, 128, 24, 0, 7);
      g.fill();
      for (let i = 0; i < 40; i++) {
        g.fillStyle = i % 2 ? 'rgba(60,30,10,.35)' : 'rgba(255,240,190,.4)';
        g.fillRect(cx + (rnd() - 0.5) * 34, 128 + (rnd() - 0.5) * 34, 3, 3);
      }
      // Tangkai dan daun.
      for (let i = 0; i < 15; i++) {
        const x = cx - 84 + rnd() * 168;
        const u = 512 - (110 + rnd() * 130);
        const b = (rnd() - 0.5) * 46;
        g.strokeStyle = hijau(rnd, 92, 32, 28);
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x, 512);
        g.quadraticCurveTo(x, (512 + u) / 2, x + b, u);
        g.stroke();
        for (let j = 0; j < 3; j++) daun(g, x + b * 0.3 * j, 505 - j * 52, (rnd() - 0.5) * 2.4, 54 + rnd() * 26, 14, hijau(rnd, 94, 34, 29 + 5 * j));
      }
    });
  });

// ------------------------------------------------------------ bentuk

const warnai = (g, fn) => {
  const p = g.attributes.position;
  const w = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) w.fill(fn(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(w, 3));
  return g;
};

/** Pinus (tinggi ±2): batang lurus, lingkaran dahan yang makin ke atas makin pendek. */
export function pinus(benih, lite) {
  const rnd = makeRng(benih);
  const H = 2.02;
  const kayu = new THREE.CylinderGeometry(0.008, 0.062, H, 9, 6).translate(0, H / 2 - 0.05, 0);
  const daunan = [];
  const tingkat = lite ? 9 : 14;
  for (let i = 0; i < tingkat; i++) {
    const u = i / (tingkat - 1);
    const y = 0.34 + (H - 0.5) * u ** 0.92;
    const n = Math.round((lite ? 5 : 7) - 3 * u);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + i * 1.3 + rnd() * 0.4;
      const L = (0.66 * (1 - u) ** 0.85 + 0.13) * (0.82 + rnd() * 0.32);
      const naik = 0.1 + 0.75 * u;
      for (const miring of lite ? [0] : [-0.5, 0.5]) {
        const g = new THREE.PlaneGeometry(1, 1, 2, 3);
        const p = g.attributes.position;
        const N = g.attributes.normal;
        const w = new Float32Array(p.count * 3);
        for (let q = 0; q < p.count; q++) {
          const s = p.getX(q) * L * 0.62;
          const t = p.getY(q) + 0.5;
          const r = L * t;
          const x = Math.cos(a) * r - Math.sin(a) * s * Math.cos(miring);
          const z = Math.sin(a) * r + Math.cos(a) * s * Math.cos(miring);
          // Dahan turun oleh beratnya, ujungnya naik lagi.
          p.setXYZ(q, x, y + r * naik - L * 0.55 * t * (1 - 0.55 * t) + s * Math.sin(miring), z);
          N.setXYZ(q, Math.cos(a) * 0.7, 0.7, Math.sin(a) * 0.7);
          w.fill((0.45 + 0.55 * t) * (0.8 + 0.25 * u), q * 3, q * 3 + 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(w, 3));
        daunan.push(g);
      }
    }
  }
  for (const r of [0, 1.57]) daunan.push(warnai(new THREE.PlaneGeometry(0.2, 0.34).rotateY(r).translate(0, H + 0.06, 0), () => 1));
  return { kayu, daun: mergeGeometries(daunan) };
}

/** Serumpun bunga (tinggi ±0,2): tangkai bersilang dan kuntum menghadap ke atas. */
export function rumpunBunga(nama, lite) {
  const k = KOLOM.indexOf(nama);
  const rnd = makeRng(300 + k);
  const out = [];
  const petak = (g, atas) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (k + uv.getX(i)) / 4, (atas ? 0.5 : 0) + uv.getY(i) * 0.5);
    return g;
  };
  const tegak = (g) => {
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return g;
  };
  for (const a of [0.2, 1.77]) out.push(tegak(petak(warnai(new THREE.PlaneGeometry(0.2, 0.2).translate(0, 0.095, 0), (x, y) => 0.55 + 2.2 * y).rotateY(a), false)));
  const n = lite ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const r = 0.022 + 0.07 * Math.sqrt(i / n);
    const g = petak(warnai(new THREE.PlaneGeometry(1, 1), () => 0.88 + rnd() * 0.14), true);
    g.scale(0.062, 0.062, 1).rotateX(-1.57 + 0.35 + rnd() * 0.5).rotateY(-a + 1.57).translate(Math.cos(a) * r, 0.105 + rnd() * 0.07, Math.sin(a) * r);
    out.push(tegak(g));
  }
  return mergeGeometries(out);
}

// ------------------------------------------------------------ stok bersama

const stok = {};
function bentuk(lite) {
  return (stok[lite ? 'hemat' : 'penuh'] ??= {
    pohon: [pohonPeneduh(7, lite), pohonPeneduh(31, lite)],
    pinus: [pinus(4, lite), pinus(19, lite)],
    perdu: perdu(9),
    rumput: rumpunRumput(),
    bunga: Object.fromEntries(KOLOM.map((n) => [n, rumpunBunga(n, lite)])),
  });
}
/** `bungkus`: pengubah bahan (Pulau Bandung menambahkan cahaya lampunya). */
function bahan(kunci, bungkus = (m) => m) {
  if (stok[kunci]) return stok[kunci];
  const kulit = (warna) => withNatureDetail(new THREE.MeshStandardMaterial({ color: warna, roughness: 0.95 }), 'kulit-kayu', { scale: 2.6, amp: 0.7, bump: 0.02, far: 14 });
  const { daun: hijauan, rumput, pelepah } = bahanTumbuhan();
  pelepah.map?.dispose();
  pelepah.dispose();
  const M = {
    daun: hijauan,
    rumput,
    ungu: bahanDaun(gambarKembang(12, 266, 27, 63, '#efe6ff')(), 0.012),
    merah: bahanDaun(gambarKembang(34, 342, 46, 74, '#f4d98a')(), 0.012),
    jarum: bahanDaun(gambarPinus(), 0.008),
    bunga: bahanDaun(gambarBunga(), 0.1),
    kulit: kulit('#5a4d3f'),
    kulitPinus: kulit('#6a4c38'),
  };
  for (const m of Object.values(M)) bungkus(m);
  return (stok[kunci] = M);
}

/** Banyak salinan satu geometri: [x, y, z, putaran, skala, terang?]. */
export function Salin({ geometry, material, list, solid = false, bayang = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    list.forEach(([x, y, z, r, s, w], i) => {
      d.position.set(x, y, z);
      d.rotation.y = r;
      d.scale.setScalar(s);
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
      const t = w ?? 0.9 + 0.2 * Math.abs(Math.sin(x * 12.9 + z * 7.3));
      ref.current.setColorAt(i, c.setRGB(t, t, t * 0.96));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
    ref.current.computeBoundingBox();
  }, [list, geometry]);
  return <instancedMesh ref={ref} geometry={geometry} material={material} args={[undefined, undefined, list.length]} castShadow={bayang} receiveShadow userData={solid ? undefined : bayang ? { walkIgnore: true } : SOFT} />;
}

/** Nama yang digambar di sini; sisanya (batu) tetap model lama. */
export const NYATA = new Set(['PohonUngu', 'PohonMerah', 'PohonHijau', 'PinusA', 'PinusB', 'Semak', 'TehA', 'TehB', 'RumputA', 'RumputB', 'Rumput', ...KOLOM]);
const DEKAT = new Set(['RumputA', 'RumputB', 'Rumput', ...KOLOM]);
const DAUNAN = { PohonUngu: 'ungu', PohonMerah: 'merah', PohonHijau: 'daun' };

/**
 * `tanaman`: { nama: [[x, y, z, putaran, skala], ...] }. `dekat`: bunga dan
 * rumput ikut digambar. `kunci`/`bungkus`: set bahan khusus sebuah pulau.
 */
export function TumbuhanNyata({ tanaman, lite, dekat, kunci = 'biasa', bungkus }) {
  const G = bentuk(lite);
  const M = bahan(kunci, bungkus);
  const isi = useMemo(() => {
    const out = [];
    const belah = (l, k) => l.filter((_, i) => i % 2 === k);
    const skala = (l, s, w) => l.map(([x, y, z, r, q], i) => [x, y, z, r, q * s, w?.(i)]);
    const pohon = (n, B, kulit, daunnya, s) => {
      for (const k of [0, 1]) {
        const l = skala(belah(tanaman[n], k), s);
        if (!l.length) continue;
        out.push([`${n}${k}k`, B[k].kayu, kulit, l, { solid: true, bayang: true }], [`${n}${k}d`, B[k].daun, daunnya, l, { bayang: true }]);
      }
    };
    for (const n of Object.keys(tanaman)) {
      if (!NYATA.has(n) || !tanaman[n].length) continue;
      if (DAUNAN[n]) pohon(n, G.pohon, 'kulit', DAUNAN[n], n === 'PohonHijau' ? 0.95 : 0.74);
      else if (n === 'PinusA' || n === 'PinusB') pohon(n, G.pinus, 'kulitPinus', 'jarum', n === 'PinusA' ? 1.02 : 0.84);
      else if (n === 'Semak') out.push([n, G.perdu, 'daun', skala(tanaman[n], 1.05, (i) => 0.78 + 0.05 * (i % 6)), {}]);
      else if (n.startsWith('Teh')) out.push([n, G.perdu, 'daun', skala(tanaman[n], 0.72, (i) => 0.9 + 0.05 * (i % 5)), {}]);
      else if (n.startsWith('Rumput')) out.push([n, G.rumput, 'rumput', tanaman[n], {}]);
      else out.push([n, G.bunga[n], 'bunga', tanaman[n], {}]);
    }
    return out;
  }, [tanaman, G]);
  useFrame(({ clock }, dt) => {
    if (!isMotionOff()) majukanAngin(clock.elapsedTime, dt);
  });
  return isi.map(([k, g, m, l, sifat]) => (dekat || !DEKAT.has(k) ? <Salin key={k} geometry={g} material={M[m]} list={l} {...sifat} /> : null));
}

