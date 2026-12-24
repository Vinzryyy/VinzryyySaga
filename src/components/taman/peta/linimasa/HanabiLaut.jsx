/**
 * Gambar untuk hanabi.js: letusan di atas laut (satu Points, dihitung di
 * vertex shader) dengan pantulannya, cahaya dan asap yang tertinggal di
 * langit, tikar dan warga ber-yukata di tepi teluk, dan enam lentera yang
 * hanyut di air.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mauTenang } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { createFigure, disposeFigure, figureMaterial } from '../../kit/figureKit';
import { poseBreath, poseCheer, poseClap, poseFan, poseFloorSit, poseLook, poseReset } from '../../kit/figureMotion';
import { manusia } from '../../kit/manusia';
import { makeRng } from '../../kit/rng';
import { WATER_Y } from '../PetaIsland';
import { lenteraAir, tikarPiknik } from '../town/kotaHidupKit';
import { PROJECT } from './KembangApi';
import { Pendar, SOFT, ayem, detak } from './ceritaBersama';
import { JAUH_API, KANAN, LAMA_HANABI, LAUT, PALING_BANYAK, diTeluk, menyala } from './hanabi';
import { LENTERA_KISAH } from './malamKota';

const EKOR = 16; // titik per percikan
const RIGHT = new THREE.Vector3(KANAN.x, 0, KANAN.z);

// Laut di sini lebih dekat: pantulannya direntang jadi alur panjang ke arah penonton.
const PANTUL = PROJECT.replace('(0.2 + 0.07 *', '(0.34 + 0.2 *');
const DEKLARASI = (n) => `
  uniform vec4 uPos[${n}];   // puncak xyz, jari-jari
  uniform vec4 uInfo[${n}];  // umur, jenis, acak, lama naik
  uniform vec2 uHidup[${n}]; // lama menyala, -
  uniform vec3 uA[${n}];
  uniform vec3 uB[${n}];
  uniform vec3 uC[${n}];
  uniform vec3 uRight;`;

const VS = (n) => `
  attribute vec3 aDir;
  attribute vec4 aRnd;  // kecepatan, ekor 0..1, acak, acak
  attribute vec2 aSh;   // letusan, inti
  ${DEKLARASI(n)}
  ${PANTUL}
  void main() {
    int i = int(aSh.x + 0.5);
    vec4 P = uPos[i], I = uInfo[i];
    float age = I.x, naik = I.w, hidup = uHidup[i].x;
    float ekor = aRnd.y;
    vec3 p = P.xyz;
    float size = 0.2;
    vAlpha = 0.0;
    vColor = uA[i];
    if (age >= 0.0 && age < naik) {
      // Naik: seutas bara emas yang berkelok halus.
      float lag = aRnd.z * 0.55;
      float t = clamp((age - lag) / naik, 0.0, 1.0);
      p.y = mix(${WATER_Y.toFixed(2)}, P.y, 1.0 - (1.0 - t) * (1.0 - t));
      p += uRight * 0.12 * sin(p.y * 1.7 + I.z * 20.0) + aDir * 0.1 * aRnd.z;
      vColor = vec3(1.0, 0.74, 0.4);
      vAlpha = step(aRnd.w, 0.05) * (1.0 - aRnd.z) * step(lag, age) * (1.0 - smoothstep(naik - 0.25, naik, age));
      size = 0.2;
    } else if (age >= naik) {
      float tau = age - naik;
      bool kiku = I.y < 0.5;
      bool botan = I.y > 0.5 && I.y < 1.5;
      bool kamuro = I.y > 1.5 && I.y < 2.5;
      bool bunga = I.y > 2.5 && I.y < 3.5;
      bool hachi = I.y > 3.5;
      float u = tau / hidup;
      // Ekornya debu bara: jaraknya acak supaya tidak terlihat bertitik-titik.
      float panjang = kamuro ? 2.6 : kiku ? 1.25 : hachi ? 0.4 : 0.16;
      float t = max(0.0, tau - ekor * panjang * (0.75 + 0.5 * fract(aRnd.w * 17.3 + ekor * 5.1)));
      float inti = aSh.y;
      vec3 dir = aDir;
      float cepat = 0.93 + 0.07 * aRnd.x;
      if (inti > 0.5 && !hachi && !bunga) cepat *= 0.42;
      if (bunga) {
        float ang = aRnd.w * 6.28318;
        float tepi = 0.3 + 0.7 * pow(abs(cos(2.5 * ang)), 0.5);
        float r = aRnd.x < 0.6 ? tepi : tepi * sqrt(fract(aRnd.x * 7.31));
        dir = uRight * sin(ang) + vec3(0.0, 1.0, 0.0) * cos(ang);
        cepat = r;
        vColor = mix(uB[i], uA[i], smoothstep(0.12, 0.45, r));
      } else if (inti > 0.5) {
        vColor = uC[i];
      } else {
        // Krisan: emas dulu, lalu berganti warna saat hampir mekar penuh.
        float ganti = kiku ? smoothstep(0.24, 0.36, u + 0.04 * aRnd.x) : kamuro ? 0.3 * aRnd.x : 0.35 * aRnd.x * aRnd.x;
        vColor = mix(uA[i], uB[i], ganti);
      }
      float laju = kamuro ? 1.5 : hachi ? 2.4 : 2.1;
      p += dir * P.w * cepat * (1.0 - exp(-laju * t));
      p.y -= (kamuro ? 0.34 : hachi ? 0.5 : 0.16) * t * t;
      if (hachi) p += vec3(sin(aRnd.z * 40.0 + t * 9.0), cos(aRnd.w * 31.0 + t * 8.0), sin(aRnd.w * 50.0 + t * 7.0)) * 0.3 * t;
      float padam = 1.0 - smoothstep(kamuro ? 0.5 : 0.52, 0.8 + 0.2 * aRnd.z, u);
      float kerlip = mix(1.0, 0.35 + 0.65 * step(0.4, fract(uTime * 7.0 + aRnd.z * 23.0)), smoothstep(0.45, 0.72, u) * (botan ? 0.4 : 1.0));
      vAlpha = padam * kerlip * (kamuro || kiku ? 0.75 * pow(1.0 - ekor, 1.1) + 0.25 * step(ekor, 0.01) : pow(1.0 - ekor, 2.0));
      vAlpha *= 1.0 - (1.0 - smoothstep(0.0, 0.12, t)) * step(0.02, ekor);
      size = (ekor < 0.01 ? (botan || bunga ? 0.42 : 0.32) : mix(0.24, 0.12, ekor)) * (hachi ? 0.75 : 1.0);
      vColor = mix(vColor, vec3(1.0, 0.94, 0.84), 0.7 * exp(-5.0 * tau));
    }
    if (vAlpha < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    place(p, size);
  }`;

const FS = `
  uniform float uMirror, uGain;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (uMirror > 0.5) c.y *= 0.3;
    float r = length(c) * 2.0;
    float a = pow(max(0.0, 1.0 - r), 1.6) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.3 * (1.0 - smoothstep(0.0, 0.35, r))) * uGain, a * (uMirror > 0.5 ? 0.26 : 1.0));
    #include <colorspace_fragment>
  }`;

// Cahaya di sekitar letusan, lalu asap tipis yang hanyut.
const VS_ASAP = (n) => `
  attribute float aSh;
  ${DEKLARASI(n)}
  varying vec2 vQ; varying vec4 vK; varying float vA;
  void main() {
    int i = int(aSh + 0.5);
    float tau = uInfo[i].x - uInfo[i].w;
    vQ = position.xy;
    float buka = 1.0 - exp(-2.4 * max(0.0, tau));
    vec3 pusat = uPos[i].xyz + uRight * 0.35 * tau - vec3(0.0, 0.1 * tau, 0.0);
    vK = vec4(mix(uA[i], uB[i], 0.5), uInfo[i].z);
    float u = tau / uHidup[i].x;
    vA = tau < 0.0 ? 0.0 : ((uInfo[i].y > 3.5 ? 0.18 : 0.5) * exp(-3.2 * tau) + 0.16 * (1.0 - smoothstep(0.3, 1.0, u)));
    vec4 mv = viewMatrix * vec4(pusat, 1.0);
    mv.xy += position.xy * uPos[i].w * (0.9 + 0.9 * buka);
    gl_Position = vA < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  }`;
const FS_ASAP = `
  varying vec2 vQ; varying vec4 vK; varying float vA;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    float r = length(vQ);
    if (r > 1.0) discard;
    float asap = 0.45 + 0.8 * (0.6 * n(vQ * 3.0 + vK.w * 40.0) + 0.4 * n(vQ * 7.0 + vK.w * 90.0));
    gl_FragColor = vec4(vK.rgb, vA * pow(1.0 - r, 1.7) * asap);
    #include <colorspace_fragment>
  }`;

function bangun(max, percik) {
  const n = max * percik * EKOR;
  const dir = new Float32Array(n * 3);
  const rnd = new Float32Array(n * 4);
  const sh = new Float32Array(n * 2);
  const rng = makeRng(77);
  let v = 0;
  for (let s = 0; s < max; s++) for (let i = 0; i < percik; i++) {
    const y = 1 - (2 * (i + 0.5)) / percik;
    const a = i * 2.39996 + s;
    const q = Math.sqrt(1 - y * y);
    const [r0, r1, r2] = [rng(), rng(), rng()];
    for (let k = 0; k < EKOR; k++, v++) {
      dir.set([Math.cos(a) * q, y, Math.sin(a) * q], v * 3);
      rnd.set([r0, k / (EKOR - 1), r1, r2], v * 4);
      sh.set([s, i % 5 === 0 ? 1 : 0], v * 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  g.setAttribute('aSh', new THREE.BufferAttribute(sh, 2));
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: max }, () => [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]).flat(), 3));
  h.setAttribute('aSh', new THREE.Float32BufferAttribute(Array.from({ length: max * 6 }, (_, i) => Math.floor(i / 6)), 1));
  return { g, h };
}

const _c = new THREE.Color();
/** Langitnya. `waktu()` = detik sejak hanabi dimulai; `kilat` diisi warna cahaya untuk warga. */
function Langit({ lite, waktu, kilat }) {
  const max = lite ? PALING_BANYAK.lite : PALING_BANYAK.penuh;
  const S = useMemo(() => {
    const arr = (f) => ({ value: Array.from({ length: max }, f) });
    const u = {
      uPos: arr(() => new THREE.Vector4()), uInfo: arr(() => new THREE.Vector4(-1, 0, 0, 1)), uHidup: arr(() => new THREE.Vector2(1, 0)),
      uA: arr(() => new THREE.Color()), uB: arr(() => new THREE.Color()), uC: arr(() => new THREE.Color()),
      uRight: { value: RIGHT }, uScale: { value: 400 }, uTime: { value: 0 }, uGain: { value: lite ? 1.35 : 1.5 },
    };
    const sifat = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false };
    const mat = (m) => new THREE.ShaderMaterial({ ...sifat, vertexShader: VS(max), fragmentShader: FS, uniforms: { ...u, uMirror: { value: m } } });
    return { u, ...bangun(max, lite ? 150 : 330), mats: [mat(0), mat(1)], asap: new THREE.ShaderMaterial({ ...sifat, vertexShader: VS_ASAP(max), fragmentShader: FS_ASAP, uniforms: u }) };
  }, [max, lite]);
  useEffect(() => () => [S.g, S.h, S.asap, ...S.mats].forEach((o) => o.dispose()), [S]);
  const slot = useRef([]);
  const bunyi = useRef(new Map());
  useFrame(({ camera, size, gl, clock }) => {
    const t = waktu();
    const { u } = S;
    u.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5];
    u.uTime.value = clock.elapsedTime % 600;
    // Tiap letusan memegang slotnya sampai padam.
    const ada = menyala(t, lite);
    const pakai = Array.from({ length: max }, (_, i) => ada.find((L) => L.id === slot.current[i]) ?? null);
    for (const L of ada) if (!pakai.includes(L)) {
      const i = pakai.indexOf(null);
      if (i >= 0) pakai[i] = L;
    }
    slot.current = pakai.map((L) => L?.id ?? -1);
    kilat.setRGB(0, 0, 0);
    pakai.forEach((L, i) => {
      if (!L) {
        u.uInfo.value[i].x = -1;
        return;
      }
      const { x, z } = diTeluk(JAUH_API + L.deep, L.side);
      const P = u.uPos.value[i].set(x, L.up, z, L.r);
      const age = t - L.t;
      u.uInfo.value[i].set(age, L.jenis, L.acak, L.naik);
      u.uHidup.value[i].x = L.umur - L.naik;
      u.uA.value[i].set(L.a);
      u.uB.value[i].set(L.b);
      u.uC.value[i].set(L.inti);
      const tau = age - L.naik;
      if (tau > 0) kilat.add(_c.set(L.a).lerp(u.uB.value[i], Math.min(1, tau)).multiplyScalar((L.r / 12) * (0.9 * Math.exp(-4 * tau) + 0.22 * Math.exp(-0.9 * tau))));
      // Siulan naik lebih dulu; dentumnya menyusul cahayanya.
      const n = bunyi.current.get(L.id) ?? 0;
      const { pan } = trainSfxSpace(camera, P, 90);
      const kuat = L.r / 11;
      if (n === 0) {
        bunyi.current.set(L.id, 1);
        if (L.naik > 1 && age < 0.4) playTrainSfx('hyuu', 0.5 * kuat, pan, L.naik);
      } else if (n === 1 && tau > 0.32) {
        bunyi.current.set(L.id, 2);
        playTrainSfx('dor', Math.min(0.6, 0.5 * kuat), pan, L.jenis === 2 || L.jenis === 4 ? 1 : 0);
      }
    });
  });
  return (
    <group userData={SOFT}>
      <mesh geometry={S.h} material={S.asap} frustumCulled={false} renderOrder={2} userData={SOFT} raycast={ayem} />
      {S.mats.map((m, i) => <points key={i} geometry={S.g} material={m} frustumCulled={false} renderOrder={3} userData={SOFT} raycast={ayem} />)}
    </group>
  );
}

// ------------------------------------------------------------ penonton di tepi teluk

const YUKATA = { outfit: 'robe', feet: 'geta', socks: '#f5f1e8', collar: '#f2ece0' };
const W = (u, v, duduk, gaya, body, top, pattern, accent, obi, hairStyle, lain = {}) => ({ u, v, duduk, gaya, spec: { ...YUKATA, body, top, pattern, accent, obi, hairStyle, hair: '#2a1f1a', skin: '#e8c4a0', ...lain } });
const KIPAS = { gear: ['uchiwa'], fan: '#f4ead8', fanAccent: '#e0566a' };
const PENONTON = [
  W(17.75, -1.05, true, 'kipas', 'dewasa', '#34507e', 'flowers', '#f1ece2', '#d0503e', 'bun', KIPAS),
  W(17.8, -1.6, true, 'tepuk', 'dewasa', '#3c4a44', 'stripes', '#c8d0c0', '#8a6a3a', 'short', { skin: '#d8a87e' }),
  W(17.95, -0.55, true, 'sorak', 'bocah', '#f0b84a', 'dots', '#fff6e0', '#d8503e', 'twin'),
  W(17.75, 1.15, true, 'tepuk', 'lansia', '#6a5a7a', 'stripes', '#d8ccd8', '#4a3a4a', 'bun', { hair: '#cfc9c0' }),
  W(17.8, 1.7, true, 'kipas', 'lansia', '#4a5a62', 'checks', '#aab8b8', '#2c3438', 'bald', { ...KIPAS, hair: '#cfc9c0' }),
  W(17.95, 0.6, true, 'sorak', 'bocah', '#5f9fd0', 'dots', '#ffffff', '#e8b84a', 'spiky', { skin: '#d8a87e' }),
  W(17.5, -2.6, false, 'tepuk', 'dewasa', '#8a3a4a', 'flowers', '#f6d8c8', '#e8c86a', 'wavy'),
  W(17.45, -3.15, false, 'sorak', 'kekar', '#2f3f5a', 'stripes', '#8aa0c0', '#c8a86a', 'cropped', { skin: '#c8966c' }),
  W(17.5, 2.75, false, 'sorak', 'ramping', '#f2dce2', 'flowers', '#d8607a', '#5a7ab0', 'pony'),
  W(17.4, 3.3, false, 'kipas', 'ramping', '#3a6a5a', 'flowers', '#e8f0d0', '#e8965a', 'bob', KIPAS),
];
const TIKAR = [[17.75, -1.1, 0.08], [17.75, 1.2, -0.1]];
const YAW = Math.atan2(LAUT.x, LAUT.z);

function Penonton({ lite, waktu, kilat }) {
  const S = useMemo(() => {
    const material = figureMaterial();
    const tikar = tikarPiknik(1.45, 0.95);
    const kain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    const list = PENONTON.filter((_, i) => !lite || i % 5 !== 4).map((q, i) => ({ ...q, ...diTeluk(q.u, q.v), seed: i * 2.17, fig: createFigure(manusia({ ...q.spec, seed: 860 + i }), material) }));
    return { material, tikar, kain, list };
  }, [lite]);
  useEffect(() => () => {
    S.list.forEach((q) => disposeFigure(q.fig));
    [S.material, S.tikar, S.kain].forEach((o) => o.dispose());
  }, [S]);
  useFrame(({ clock }) => {
    const t = detak(clock);
    const T = waktu();
    const puncak = T > 50 && T < LAMA_HANABI;
    const usai = T > LAMA_HANABI - 2.2;
    const diam = mauTenang();
    S.material.emissive.copy(kilat).multiplyScalar(0.075);
    S.kain.emissive.copy(kilat).multiplyScalar(0.05);
    S.list.forEach((q) => {
      const f = q.fig;
      poseReset(f);
      if (q.duduk) poseFloorSit(f, q.gaya === 'sorak' ? 0.2 : 0.7);
      poseBreath(f, t, q.seed);
      poseLook(f, 0.22 * Math.sin(t * 0.21 + q.seed), -0.34 - 0.06 * Math.sin(t * 0.3 + q.seed), 1);
      if (diam) return;
      if (usai) poseClap(f, t + q.seed, 2.3, 1);
      else if (q.gaya === 'kipas') poseFan(f, t * 0.55 + q.seed, 1);
      else if (q.gaya === 'sorak' && puncak) poseCheer(f, t + q.seed, 0.5 + 0.5 * Math.sin(t * 0.7 + q.seed));
    });
  });
  return (
    <group userData={{ noBatch: true }}>
      {TIKAR.map(([u, v, r]) => {
        const p = diTeluk(u, v);
        return <mesh key={v} geometry={S.tikar} material={S.kain} position={[p.x, 0, p.z]} rotation={[0, YAW + r, 0]} userData={SOFT} raycast={ayem} />;
      })}
      {S.list.map((q) => (
        <group key={q.seed} position={[q.x, q.duduk ? 0.03 : 0, q.z]} rotation={[0, YAW, 0]} userData={SOFT}>
          <primitive object={q.fig.mesh} scale={q.fig.m.scale} />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ lentera hanyut

const HANYUT = LENTERA_KISAH.map((L, i) => ({ u: 23.5 + ((i * 7) % 5) * 1.1, v: -5.2 + i * 2.05, w: L.warna }));
function LenteraHanyut({ waktu }) {
  const S = useMemo(() => ({
    set: HANYUT.map((L) => lenteraAir(L.w)),
    kayu: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    kertas: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  }), []);
  useEffect(() => () => {
    S.set.forEach((s) => [s.body, s.glow].forEach((g) => g.dispose()));
    S.kayu.dispose();
    S.kertas.dispose();
  }, [S]);
  const ref = useRef([]);
  const pendar = useMemo(() => [{ p: [0, 0.085, 0], w: '#ffb45a', u: 1.5 }], []);
  const terang = useRef(new Float32Array([0.85]));
  useFrame(({ clock }) => {
    const t = detak(clock);
    const T = Math.max(0, waktu());
    ref.current.forEach((o, i) => {
      if (!o) return;
      const L = HANYUT[i];
      const p = diTeluk(L.u + T * 0.05, L.v + 0.35 * Math.sin(t * 0.11 + i * 1.7));
      o.position.set(p.x, WATER_Y + 0.12 + 0.03 * Math.sin(t * 0.9 + i * 2), p.z);
      o.rotation.set(0.05 * Math.sin(t * 0.8 + i), t * 0.06 + i, 0.05 * Math.cos(t * 0.7 + i));
    });
  });
  return HANYUT.map((L, i) => (
    <group key={L.v} ref={(o) => (ref.current[i] = o)} scale={2.6} userData={SOFT}>
      <mesh geometry={S.set[i].body} material={S.kayu} userData={SOFT} raycast={ayem} />
      <mesh geometry={S.set[i].glow} material={S.kertas} userData={SOFT} raycast={ayem} />
      <Pendar titik={pendar} terang={terang} />
    </group>
  ));
}

export default function HanabiLaut({ lite, waktu }) {
  const kilat = useMemo(() => new THREE.Color(0, 0, 0), []);
  return (
    <>
      <Langit lite={lite} waktu={waktu} kilat={kilat} />
      <Penonton lite={lite} waktu={waktu} kilat={kilat} />
      <LenteraHanyut waktu={waktu} />
    </>
  );
}
