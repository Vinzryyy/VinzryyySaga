/**
 * Bandung Timur yang tampak (letak dan bentuknya di timur.js): tanah dan air
 * danau, jalan rindang berpaving, jalan setapak, dermaga kayu, perahu pasar
 * apung, kios bunga, dan bebek. Bingkai lokal Pulau Bandung.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playSfx } from '../../../../lib/townSfx';
import { useBakedProps } from '../../kit/BakedProps';
import { withNatureDetail } from '../../kit/natureDetail';
import { basahi } from '../cuaca';
import { kabari } from '../walk/jelajah';
import { AIR_DANAU_MAT, TANAH_GLSL } from './airBandung';
import { insetLama } from './bandung';
import { BAMBU, BULB, Banyak, Lentera, P, PAPAN_GEO, SOFT, TALI, TIANG_GEO, tali } from './bandungAlat';
import { catat, sentuhan } from './bandungSentuh';
import { lampLit, uNight } from './cahayaBandung';
import {
  AIR_DANAU,
  BANGKU_TIMUR,
  BEBEK,
  DANAU,
  DERMAGA_DANAU,
  BEDENG,
  DERMAGA_Y,
  GANG,
  GAPURA,
  JEMURAN,
  JENDELA,
  KABAR_PERAHU,
  KIOS,
  LAMPION_PERAHU,
  LAMPU_RINDANG,
  LENTERA_DANAU,
  MENARA_P,
  PAPAN_DANAU,
  PAPAN_STROBERI,
  PERAHU,
  PERAHU_KOSONG,
  RINDANG,
  RINDANG_HALF,
  RUMAH,
  SETAPAK,
  SETAPAK_HALF,
  STROBERI,
  STROBERI_TUMBUH,
  TIMUR,
  jarakDanau,
  timurH,
  timurInset,
  timurPlants,
} from './timur';
import { TumbuhanNyata } from './tumbuhanNyata';

const noRay = () => null;
const { smoothstep } = THREE.MathUtils;
const h2 = (x, z) => {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, z) {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [fx, fz] = [x - ix, z - iz].map((f) => f * f * (3 - 2 * f));
  return (h2(ix, iz) * (1 - fx) + h2(ix + 1, iz) * fx) * (1 - fz) + (h2(ix, iz + 1) * (1 - fx) + h2(ix + 1, iz + 1) * fx) * fz;
}

// ------------------------------------------------------------ tanah

/** Lereng dan pantai: sama dengan PROFILE di pulau_bandung.py. */
const LERENG = [[0, 0], [0.09, -0.04], [0.16, -0.14], [0.24, -0.7], [0.33, -0.79], [0.9, -0.86], [1, -1], [1.15, -1.52], [1.3, -1.6], [1.9, -1.66], [2.8, -1.86], [4.1, -2.6]];
function lereng(d) {
  if (d <= 0) return 0;
  const i = LERENG.findIndex((q) => d <= q[0]);
  if (i < 0) return -2.6;
  const [[a, b], [c, e]] = [LERENG[i - 1], LERENG[i]];
  return b + ((d - a) / (c - a)) * (e - b);
}
const PASIR = ['#dcc090', '#c8a873'];
const TEBING = ['#8a5b3d', '#6f452d'];
const RUMPUT = ['#74a243', '#5f8d38'];
const DASAR = ['#7a7458', '#5c573f'];
const TEPIAN = ['#8f8460', '#786a48'];

/** Cincin-cincin dari pusat C ke laut, seperti tanah lamanya; `lama(x, z)`: jarak ke tepi tanah lain yang menutupinya. */
export function buatTanah(C, inset, tinggi, lama, jarakAir = () => 9) {
  const NA = 340;
  const DALAM = 60;
  const LUAR = [0.04, 0.09, 0.125, 0.16, 0.2, 0.24, 0.33, 0.5, 0.7, 0.9, 1, 1.15, 1.3, 1.6, 1.9, 2.4, 2.8, 3.4, 4.1];
  const pos = [C.x, tinggi(C.x, C.z), C.z];
  const warna = [];
  const ix = [];
  const [c, q] = [new THREE.Color(), new THREE.Color()];
  const beri = (x, z, d) => {
    const jd = jarakAir(x, z);
    const [a, b] = d > 0.62 ? PASIR : d > 0.1 ? TEBING : jd < -0.12 ? DASAR : jd < 0.05 ? TEPIAN : RUMPUT;
    const t = 0.5 + (noise(x * 0.9, z * 0.9) - 0.5) * 0.9 + (noise(x * 3.2 + 7, z * 3.2) - 0.5) * 0.6 + (noise(x * 11, z * 11 + 3) - 0.5) * 0.6;
    c.set(a).lerp(q.set(b), Math.min(1, Math.max(0, t)));
    warna.push(c.r, c.g, c.b);
  };
  beri(C.x, C.z, -5);
  for (let k = 0; k < NA; k++) {
    const a = (k / NA) * Math.PI * 2;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    let r = 2;
    while (inset(C.x + ux * r, C.z + uz * r) > 0) r += 0.04;
    for (let i = 1; i <= DALAM + LUAR.length; i++) {
      const d = i <= DALAM ? 0 : LUAR[i - DALAM - 1];
      const rr = i <= DALAM ? (r * i) / DALAM : r + d;
      const [x, z] = [C.x + ux * rr, C.z + uz * rr];
      // Di bawah tanah lama sedikit, supaya kedua permukaannya tidak berkedip.
      const y = lereng(d) + (d ? 0 : tinggi(x, z)) - 0.02 * smoothstep(lama(x, z), 0.02, 0.2) + (d > 0.3 ? 0.05 * (noise(x * 2, z * 2) - 0.5) : 0);
      pos.push(x, y, z);
      beri(x, z, i <= DALAM ? r * (i / DALAM - 1) : d);
    }
  }
  const N = DALAM + LUAR.length;
  const at = (k, i) => (i ? 1 + (k % NA) * N + i - 1 : 0);
  for (let k = 0; k < NA; k++) {
    ix.push(0, at(k + 1, 1), at(k, 1));
    for (let i = 1; i < N; i++) ix.push(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i), at(k + 1, i + 1), at(k, i + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** Permukaan danau; aTepi 1 di garis air. */
function buatAir() {
  const pos = [DANAU.x, AIR_DANAU, DANAU.z];
  const tepi = [0];
  const ix = [];
  const [NA, NR] = [96, 7];
  for (let k = 0; k < NA; k++) {
    const a = (k / NA) * Math.PI * 2;
    let r = 1;
    while (jarakDanau(DANAU.x + Math.cos(a) * r, DANAU.z + Math.sin(a) * r) < 0.02) r += 0.02;
    for (let i = 1; i <= NR; i++) {
      const u = 1 - (1 - i / NR) ** 1.6;
      pos.push(DANAU.x + Math.cos(a) * r * u, AIR_DANAU, DANAU.z + Math.sin(a) * r * u);
      tepi.push(u ** 3);
    }
  }
  const at = (k, i) => 1 + (k % NA) * NR + i - 1;
  for (let k = 0; k < NA; k++) {
    ix.push(0, at(k + 1, 1), at(k, 1));
    for (let i = 1; i < NR; i++) ix.push(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i), at(k + 1, i + 1), at(k, i + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTepi', new THREE.Float32BufferAttribute(tepi, 1));
  g.setIndex(ix);
  return g;
}

// ------------------------------------------------------------ jalan

/** Pita menyusuri P: `irisan` = [geser, y, warna, alpha] dari kiri ke kanan. */
export function pita(P, irisan, { pudar = 0, lebar = () => 1, tinggi = null } = {}) {
  const pos = [];
  const warna = [];
  const uv = [];
  const ix = [];
  const c = new THREE.Color();
  const n = irisan.length;
  P.forEach((p, i) => {
    const f = pudar ? Math.min(1, i / pudar, (P.length - 1 - i) / pudar) : 1;
    irisan.forEach(([d, y, w, a = 1]) => {
      const k = d * lebar(i);
      const [x, z] = [p.x + p.uz * k, p.z - p.ux * k];
      pos.push(x, y + (tinggi ? tinggi(x, z) : 0), z);
      uv.push(p.s, d);
      c.set(w).multiplyScalar(0.94 + 0.12 * h2(i, d * 9));
      warna.push(c.r, c.g, c.b, a * f);
    });
    if (i) for (let j = 0; j < n - 1; j++) {
      const [q, o] = [(i - 1) * n + j, i * n + j];
      ix.push(q, q + 1, o, q + 1, o + 1, o);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    g.setIndex(ix);
    g.computeVertexNormals();
  }
  return g;
}
const H = RINDANG_HALF;
const KERB = '#a79f8f';
const BATA = '#9a6a52';
export const buatBata = (P) =>
  pita(P, [[H + 0.02, -0.02, KERB], [H + 0.01, 0.055, KERB], [H - 0.07, 0.055, KERB], [H - 0.075, 0.034, BATA], [0, 0.04, BATA], [-H + 0.075, 0.034, BATA], [-H + 0.07, 0.055, KERB], [-H - 0.01, 0.055, KERB], [-H - 0.02, -0.02, KERB]]);
const S = SETAPAK_HALF;
export const buatSetapak = (P, i, tinggi) =>
  pita(P, [[S, 0.008, '#87714d', 0], [S * 0.55, 0.014, '#a3875b', 0.85], [0, 0.017, '#b69b6e', 1], [-S * 0.55, 0.014, '#a3875b', 0.85], [-S, 0.008, '#87714d', 0]], { pudar: i >= 3 ? 5 : 3, lebar: (k) => 0.95 + 0.15 * Math.sin(k * 0.6 + i), tinggi });
/** Paving bata bersusun selang-seling mengikuti arah jalan. */
const PAVING = `
  {
    vec2 q = vJalan * vec2(11.0, 22.0);
    if (abs(vJalan.y) < ${(H - 0.075).toFixed(3)}) {
      q.x += 0.5 * mod(floor(q.y), 2.0);
      vec2 f = abs(fract(q) - 0.5);
      float sela = max(smoothstep(0.43, 0.49, f.x), smoothstep(0.38, 0.48, f.y));
      float w = bH(floor(q) + 3.0);
      diffuseColor.rgb *= 0.78 + 0.42 * w;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.17, 0.13), 0.7 * sela * (1.0 - smoothstep(4.0, 9.0, length(vViewPosition))));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.2, 0.08), 0.35 * smoothstep(0.55, 0.85, bN(vLampPos.xz * 1.7)) * smoothstep(0.1, 0.5, abs(vJalan.y)));
    }
    diffuseColor.rgb *= 0.9 + 0.2 * bN(vLampPos.xz * 6.0);
  }`;
function bahanJalan() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vJalan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvJalan = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vJalan;');
  };
  // `uv` hanya ada kalau bahannya memakai tekstur; ini memaksanya tanpa tekstur.
  m.defines = { ...m.defines, USE_UV: '' };
  m.customProgramCacheKey = () => 'rindang';
  return lampLit(m, { warna: PAVING, kunci: 'rindang' });
}

// ------------------------------------------------------------ dermaga

const DERMAGA = (() => {
  const papan = [];
  const tiang = [];
  const talis = [];
  DERMAGA_DANAU.forEach(([x0, x1, z0, z1], q) => {
    const sejajarX = q !== 2; // dermaga selatan memanjang ke z
    const [a, b] = sejajarX ? [x0, x1] : [z0, z1];
    const n = Math.round((b - a) / 0.105);
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * (i + 0.5)) / n;
      const lebar = (sejajarX ? z1 - z0 : x1 - x0) + 0.05 * Math.sin(i * 5.1);
      const tengah = (sejajarX ? z0 + z1 : x0 + x1) / 2 + 0.012 * Math.sin(i * 3.3);
      const s = [(b - a) / n - 0.012, 0.03, lebar];
      papan.push({ p: sejajarX ? [u, DERMAGA_Y - 0.016 + (q === 1 ? 0.004 : 0), tengah] : [tengah, DERMAGA_Y - 0.016, u], r: [0, sejajarX ? 0 : Math.PI / 2, 0], s, c: 0.66 + 0.2 * h2(i, q) });
    }
    for (let u = a + 0.12; u <= b - 0.08; u += (b - a - 0.24) / Math.max(1, Math.round((b - a) / 1.1)))
      for (const v of sejajarX ? [z0 + 0.06, z1 - 0.06] : [x0 + 0.06, x1 - 0.06]) tiang.push({ p: sejajarX ? [u, -0.13, v] : [v, -0.13, u], s: [0.034, 0.5, 0.034], c: 0.8 });
  });
  // Tiang tambat dan tali perahu, lalu tiang lentera.
  PERAHU.forEach((p) => {
    const sisi = p.z < -2.7 ? -3.24 : -2.16;
    for (const d of [-0.55, 0.55]) {
      tiang.push({ p: [p.x + d, 0.12, sisi], s: [0.026, 0.3, 0.026], c: 0.75 });
      talis.push(...tali([p.x + d, 0.22, sisi], [p.x + d * 1.25, 0.14, p.z + (sisi - p.z) * 0.45], 0.05, 0.008, 4));
    }
  });
  LENTERA_DANAU.forEach(([x, y, z]) => tiang.push({ p: [x, y / 2 - 0.06, z], s: [0.02, y + 0.05, 0.02], c: 0.75 }));
  return { papan, tiang, talis };
})();

/** Bahan tanah dan jalan, dibuang saat tidak dipakai lagi. */
export function useBahanTanah() {
  const mat = useMemo(
    () => ({
      tanah: lampLit(withNatureDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'tanah-detail', { scale: 0.55, amp: 0.5, bump: 0.012, far: 10 }), { warna: TANAH_GLSL, kunci: 'tanah' }),
      rindang: bahanJalan(),
      setapak: lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { warna: 'diffuseColor.rgb *= 0.8 + 0.4 * bN(vLampPos.xz * 9.0);', kunci: 'setapak' }),
    }),
    [],
  );
  useEffect(() => {
    const kering = [mat.tanah, mat.rindang].map((m) => basahi(m));
    return () => kering.forEach((f) => f());
  }, [mat]);
  useEffect(() => () => Object.values(mat).forEach((m) => m.dispose()), [mat]);
  return mat;
}

/** Tanah, danau, jalan, dan dermaga: semuanya dari angka, tanpa unduhan. */
export default function PulauBandungTimur() {
  const mat = useBahanTanah();
  const geo = useMemo(() => ({ tanah: buatTanah(TIMUR, timurInset, timurH, insetLama, jarakDanau), air: buatAir(), rindang: [RINDANG, GANG].map(buatBata), setapak: SETAPAK.map((P, i) => buatSetapak(P, i)) }), []);
  useEffect(() => () => [geo.tanah, geo.air, ...geo.rindang, ...geo.setapak].forEach((g) => g.dispose()), [geo]);
  return (
    <>
      <mesh geometry={geo.tanah} material={mat.tanah} receiveShadow userData={SOFT} />
      <mesh geometry={geo.air} material={AIR_DANAU_MAT} userData={SOFT} />
      {geo.rindang.map((g, i) => (
        <mesh key={i} geometry={g} material={mat.rindang} receiveShadow userData={SOFT} />
      ))}
      {geo.setapak.map((g, i) => (
        <mesh key={i} geometry={g} material={mat.setapak} receiveShadow userData={SOFT} raycast={noRay} />
      ))}
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={DERMAGA.papan} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={DERMAGA.tiang} />
      <Banyak geometry={TIANG_GEO} material={TALI} list={DERMAGA.talis} />
      <Lentera list={LENTERA_DANAU} />
    </>
  );
}

// ------------------------------------------------------------ tanaman

const bungkus = (m) => lampLit(m);
/** Tiap titik rumput menjadi serumpun kecil; `tinggi`: tanahnya bila miring. */
export function rumpun({ RumputA = [], RumputB = [], ...rest }, lite, tinggi) {
  const Rumput = [...RumputA, ...RumputB].flatMap(([x, y, z, r], i) =>
    Array.from({ length: lite ? 1 : 3 }, (_, k) => {
      const [px, pz] = [x + (h2(i, k) - 0.5) * 0.26, z + (h2(k + 5, i) - 0.5) * 0.26];
      return [px, tinggi ? tinggi(px, pz) - 0.01 : y, pz, r + k, 0.65 + 0.7 * h2(i + 3, k), 1 + 0.5 * h2(i, k + 9)];
    }),
  );
  return { ...rest, Rumput };
}
/** Pohon, bunga, dan rumput bagian timur; batunya dari model alam (`Instances` dari PulauBandung). */
export function TanamanTimur({ lite, close, Instances }) {
  const baked = useBakedProps();
  const { batu, nyata } = useMemo(() => {
    const { BatuA = [], BatuB = [], BatuC = [], ...rest } = timurPlants(lite, insetLama);
    return { batu: { BatuA, BatuB, BatuC }, nyata: rumpun(rest, lite) };
  }, [lite]);
  if (!baked) return null;
  lampLit(baked.material, { doubleSide: true });
  return (
    <>
      {Object.entries(batu).map(([n, list]) => baked.geo[n] && <Instances key={n} geometry={baked.geo[n]} material={baked.material} list={list} />)}
      <TumbuhanNyata tanaman={nyata} lite={lite} dekat={close} kunci="bandung" bungkus={bungkus} />
    </>
  );
}

// ------------------------------------------------------------ benda

/** Bangku dan lampu taman: model yang sama dengan bagian lama. */
export function Perabot({ bangku, lampu, tinggi = () => 0 }) {
  const baked = useBakedProps();
  if (!baked) return null;
  const p = { geo: baked.geo, mat: lampLit(baked.material) };
  return (
    <>
      {bangku.map((b) => (
        <P key={b.id} {...p} name="Bangku" x={b.x} y={tinggi(b.x, b.z)} z={b.z} r={b.r} />
      ))}
      {lampu.map(([x, z]) => (
        <React.Fragment key={x}>
          <P {...p} name="LampuJalan" x={x} z={z} />
          <P {...p} name="KacaLampu" x={x} z={z} />
        </React.Fragment>
      ))}
    </>
  );
}

export const PerabotTimur = () => <Perabot bangku={BANGKU_TIMUR} lampu={LAMPU_RINDANG} />;

const LAMPION_GEO = new THREE.SphereGeometry(0.045, 12, 8);
const LAMPION = LAMPION_PERAHU.map((p) => ({ p, s: [1, 1, 1] }));
const AMBIL = 1.6; // detik goyangan perahu setelah disentuh
export function IsiTimur() {
  const baked = useBakedProps();
  const perahu = useRef([]);
  const kosong = useRef([]);
  const bebek = useRef([]);
  const jam = useRef(0);
  useEffect(() => {
    const on = (e) => {
      const id = e.detail;
      if (KABAR_PERAHU[id]) {
        if (jam.current - sentuhan(id) < 1) return;
        catat(id, jam.current);
        playSfx('tap');
        kabari(...KABAR_PERAHU[id]);
      } else if (id === 'kios') {
        playSfx('paperSlide');
        kabari('Kios Kembang', 'Wanginya campur-campur. Yang ungu paling lembut.');
      }
    };
    window.addEventListener('arme:bandung', on);
    return () => window.removeEventListener('arme:bandung', on);
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    jam.current = t;
    if (isMotionOff()) return;
    // Perahu berpenjual hampir diam (penjualnya duduk di dalamnya); yang kosong mengayun.
    perahu.current.forEach((g, i) => {
      if (!g) return;
      const a = t - sentuhan(`perahu-${PERAHU[i].id}`);
      g.rotation.x = 0.006 * Math.sin(t * 0.9 + i * 2) + (a < AMBIL ? 0.05 * Math.sin(a * 9) * (1 - a / AMBIL) : 0);
    });
    kosong.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = AIR_DANAU + 0.008 * Math.sin(t * 1.1 + i * 2);
      g.rotation.x = 0.03 * Math.sin(t * 0.8 + i);
    });
    bebek.current.forEach((g, i) => {
      if (!g) return;
      const b = BEBEK[i];
      const a = b.a + t * b.laju * 0.6;
      g.position.set(b.x + Math.cos(a) * b.r * 1.3, AIR_DANAU + 0.004 * Math.sin(t * 3 + i), b.z + Math.sin(a) * b.r);
      g.rotation.y = Math.atan2(-Math.cos(a) * Math.sign(b.laju), -Math.sin(a) * 1.3 * Math.sign(b.laju));
    });
  });
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  const p = { geo, mat };
  return (
    <>
      {PERAHU.map((b, i) => (
        <group key={b.id} position={[b.x, AIR_DANAU, b.z]} rotation={[0, b.r + Math.PI, 0]}>
          <mesh ref={(g) => (perahu.current[i] = g)} geometry={geo[b.model]} material={mat} castShadow receiveShadow userData={{ walkIgnore: true }} />
        </group>
      ))}
      {PERAHU_KOSONG.map((b, i) => (
        <group key={b.x} ref={(g) => (kosong.current[i] = g)} position={[b.x, AIR_DANAU, b.z]} rotation={[0, b.r, 0]}>
          <mesh geometry={geo.PerahuKosong} material={mat} receiveShadow userData={SOFT} />
        </group>
      ))}
      <Banyak geometry={LAMPION_GEO} material={BULB} list={LAMPION} />
      <P {...p} name="KiosBunga" x={KIOS.x} z={KIOS.z} r={KIOS.r} castShadow />
      <P {...p} name="PapanDanau" x={PAPAN_DANAU.x} z={PAPAN_DANAU.z} r={PAPAN_DANAU.r} castShadow />
      {BEBEK.map((b, i) => (
        <mesh key={i} ref={(g) => (bebek.current[i] = g)} geometry={geo.Bebek} material={mat} position={[b.x + b.r, AIR_DANAU, b.z]} scale={b.k ?? 1} userData={SOFT} raycast={noRay} />
      ))}
    </>
  );
}

// ------------------------------------------------------------ kampung, menara, stroberi

const KACA_MAT = new THREE.MeshStandardMaterial({ color: '#56707c', roughness: 0.25, emissive: '#ffb95e', emissiveIntensity: 0 });
const KACA_GEO = new THREE.PlaneGeometry(1, 1);
const KACA = RUMAH.flatMap((b) => {
  const [c, s] = [Math.cos(b.r + Math.PI), Math.sin(b.r + Math.PI)];
  return JENDELA.map(([x, y, w, h]) => ({ p: [b.x + c * x + s * 0.483, y, b.z - s * x + c * 0.483], r: [0, b.r + Math.PI, 0], s: [w, h, 1] }));
});
const LAMPU_MENARA = [{ p: [MENARA_P.x, MENARA_P.y + 1.27, MENARA_P.z], s: [1.3, 1.3, 1.3] }];
/** Stroberi: kerucut membulat dengan tangkai hijau, warnanya per titik. */
const BERI_GEO = (() => {
  const g = new THREE.LatheGeometry([[0.001, -0.036], [0.014, -0.026], [0.024, -0.008], [0.025, 0.006], [0.017, 0.017], [0.016, 0.018], [0.02, 0.023], [0.001, 0.021]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  const p = g.attributes.position;
  const c = new THREE.Color();
  const w = [];
  for (let i = 0; i < p.count; i++) {
    c.set(p.getY(i) > 0.0175 ? '#4f9a3c' : '#e02b33');
    w.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(w, 3));
  return g;
})();
const BERI_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
const BERI = STROBERI.flat();
const PETIK = ['Manis. Sedikit asam di ujungnya.', 'Yang ini paling merah.', 'Satu lagi, janji yang terakhir.', 'Bedengnya masih penuh, tenang.'];
const mat4 = new THREE.Matrix4();
const putar = new THREE.Quaternion();
const eul = new THREE.Euler();
const pos3 = new THREE.Vector3();
const skala3 = new THREE.Vector3();

/** Buah yang bisa dipetik: yang diambil hilang, lalu tumbuh lagi pelan-pelan. */
function Stroberi() {
  const ref = useRef(null);
  const st = useRef({ t: 0, petik: BERI.map(() => -999), n: 0, kotor: true });
  useEffect(() => {
    const on = (e) => {
      const m = /^stroberi-(\d+)$/.exec(e.detail);
      if (!m) return;
      const s = st.current;
      const awal = +m[1] * 10;
      let i = -1;
      for (let k = 0; k < 10 && i < 0; k++) {
        const j = awal + ((k * 3 + s.n) % 10);
        if (s.t - s.petik[j] >= STROBERI_TUMBUH) i = j;
      }
      if (i < 0) {
        kabari('Bedeng ini habis', 'Tunggu sebentar, atau coba bedeng sebelah.');
        return;
      }
      s.petik[i] = s.t;
      s.n++;
      s.kotor = true;
      playSfx('tap');
      kabari(`${s.n} stroberi`, PETIK[(s.n - 1) % PETIK.length]);
    };
    window.addEventListener('arme:bandung', on);
    return () => window.removeEventListener('arme:bandung', on);
  }, []);
  useFrame(({ clock }) => {
    const s = st.current;
    s.t = clock.elapsedTime;
    if (!s.kotor || !ref.current) return;
    let tumbuh = false;
    BERI.forEach(([x, y, z, r, k], i) => {
      const a = s.t - s.petik[i];
      const u = a >= STROBERI_TUMBUH ? 1 : smoothstep(a, STROBERI_TUMBUH * 0.4, STROBERI_TUMBUH);
      if (u < 1) tumbuh = true;
      mat4.compose(pos3.set(x, y, z), putar.setFromEuler(eul.set(0.5 * Math.sin(r), r, 0.4)), skala3.setScalar(Math.max(0.001, u * k * 1.35)));
      ref.current.setMatrixAt(i, mat4);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    s.kotor = tumbuh;
  });
  return <instancedMesh ref={ref} args={[BERI_GEO, lampLit(BERI_MAT), BERI.length]} frustumCulled={false} userData={SOFT} raycast={noRay} />;
}

/** Rumah warna-warni, gapura, jemuran, menara pandang, dan kebun stroberi. */
export function KampungTimur() {
  const baked = useBakedProps();
  const jemur = useRef([]);
  useFrame(({ clock }) => {
    KACA_MAT.emissiveIntensity = 1.25 * uNight.value;
    if (isMotionOff()) return;
    jemur.current.forEach((g, i) => {
      if (g) g.rotation.x = 0.07 * Math.sin(clock.elapsedTime * 1.3 + i * 1.7) + 0.03 * Math.sin(clock.elapsedTime * 2.9 + i);
    });
  });
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  const p = { geo, mat };
  return (
    <>
      {RUMAH.map((b) => (
        <P key={`${b.x}`} {...p} name={b.model} x={b.x} z={b.z} r={b.r} castShadow />
      ))}
      <Banyak geometry={KACA_GEO} material={KACA_MAT} list={KACA} />
      <P {...p} name="GapuraKampung" x={GAPURA.x} z={GAPURA.z} r={GAPURA.r} castShadow />
      {JEMURAN.map((b, i) => (
        <group key={b.x} position={[b.x, b.y, b.z]} rotation={[0, b.r, 0]} scale={[1.1, 1, 1]}>
          <mesh ref={(g) => (jemur.current[i] = g)} geometry={geo.Jemuran} material={mat} userData={SOFT} raycast={noRay} />
        </group>
      ))}
      <P {...p} name="MenaraPandang" x={MENARA_P.x} z={MENARA_P.z} r={Math.PI} castShadow />
      <Banyak geometry={LAMPION_GEO} material={BULB} list={LAMPU_MENARA} />
      {BEDENG.map((b) => (
        <P key={`${b.x},${b.z}`} {...p} name="Bedeng" x={b.x} z={b.z} />
      ))}
      <P {...p} name="PapanStroberi" x={PAPAN_STROBERI.x} z={PAPAN_STROBERI.z} r={PAPAN_STROBERI.r} />
      <Stroberi />
    </>
  );
}
