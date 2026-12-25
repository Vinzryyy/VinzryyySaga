/**
 * Adegan "Perhentian Berikutnya" di Terminal Senja (jejakSenja.js): lentera
 * yang dilepas, tiang cahaya di tiap pulau yang pernah dilewati, lentera kecil
 * yang naik dari sana, dan Pohon Terakhir yang mekar bagi karcis yang penuh.
 */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { makeRng } from '../../kit/rng';
import { kabari } from '../walk/jelajah';
import { JamCerita, Pendar, Penuntun, SOFT, ayem, bahanSinar, belumMalam, detak, useCerita } from './ceritaBersama';
import { LANGKAH_MIMPI, getMimpi, setMimpi } from './jejakMimpi';
import { getMalam, subscribeMalam } from './malamKota';
import { LANGKAH_SENJA, LEPAS, NYALA_PULAU, bolehLepas, getSenja, lewatSenja, malamSenja, sampaiSenja, setSenja, subscribeSenja, telapakSenja, tamatSenja } from './jejakSenja';
import { penuh, subscribeKarcis } from './karcis';
import { SUN, TERRACE } from './layout';

const halus = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// ------------------------------------------------------------ lentera

const KERTAS_GEO = (() => {
  // Lampion langit: kertas menggembung, terbuka di bawah.
  const p = [[0.115, 0], [0.135, 0.06], [0.15, 0.14], [0.148, 0.22], [0.12, 0.29], [0.06, 0.325], [0, 0.33]].map(([x, y]) => new THREE.Vector2(x, y));
  return mergeGeometries([new THREE.LatheGeometry(p, 14), new THREE.TorusGeometry(0.115, 0.004, 5, 20).rotateX(Math.PI / 2)].map((g) => g.toNonIndexed()));
})();
const bahanKertas = () =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying float vY; varying float vF; varying float vK;
      void main() { vY = position.y / 0.33; vec4 p = vec4(position, 1.0); vK = 0.0;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; vK = instanceMatrix[3][0] * 3.1;
        #endif
        vec4 mv = modelViewMatrix * p; vF = position.x * 9.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; varying float vY; varying float vF; varying float vK;
      void main() { float n = 0.94 + 0.06 * sin(uT * 6.0 + vK); float rusuk = 0.94 + 0.06 * cos(vF * 5.0);
        vec3 c = mix(vec3(1.0, 0.5, 0.14), vec3(0.5, 0.09, 0.03), smoothstep(-0.05, 0.95, vY)) * n * rusuk; gl_FragColor = vec4(c * 0.95, 1.0);
        #include <colorspace_fragment>
      }`,
  });

const NAIK = 26; // detik sampai menjadi titik di langit
const TUNGGU = [LEPAS[0], 0.42, LEPAS[1]];
function LenteraCerita() {
  const S = useSyncExternalStore(subscribeSenja, getSenja);
  const g = useRef(null);
  const st = useRef({ t: S.lepas ? NAIK : 0 });
  const mat = useMemo(() => bahanKertas(), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const terang = useRef(new Float32Array(1));
  const titik = useMemo(() => [{ p: [0, 0.12, 0], w: '#ff9a4a', u: 1.1 }], []);
  useFrame(({ clock }, dt) => {
    const s = st.current;
    const ada = lewatSenja('ujung', S);
    g.current.visible = ada && !(S.lepas && s.t >= NAIK && S.usai);
    if (!ada) {
      s.t = 0;
      return;
    }
    if (S.lepas) s.t = isMotionOff() ? NAIK : Math.min(NAIK, s.t + Math.min(dt, 0.1));
    const t = detak(clock);
    const u = s.t / NAIK;
    const maju = 9 * u * u;
    g.current.position.set(TUNGGU[0] + SUN.x * maju + 0.12 * Math.sin(t * 0.6) * Math.min(1, u * 8), TUNGGU[1] + (S.lepas ? 7.2 * u ** 1.25 : 0.015 * Math.sin(t * 1.6)), TUNGGU[2] + SUN.z * maju);
    g.current.rotation.set(0.05 * Math.sin(t * 0.9), t * 0.12, 0.05 * Math.cos(t * 0.7));
    mat.uniforms.uT.value = t;
    terang.current[0] = 0.55 + 0.06 * Math.sin(t * 7);
  });
  return (
    <group ref={g} visible={false} userData={SOFT}>
      <mesh geometry={KERTAS_GEO} material={mat} userData={SOFT} raycast={ayem} />
      <Pendar titik={titik} terang={terang} />
    </group>
  );
}

// ------------------------------------------------------------ pulau-pulau menyala

const TIANG_GEO = new THREE.CylinderGeometry(1, 0.7, 1, 28, 1, true).translate(0, 0.5, 0);
const PER_PULAU = 7;
function PulauMenyala() {
  const S = useSyncExternalStore(subscribeSenja, getSenja);
  const nyala = useRef(NYALA_PULAU.map(() => 0));
  const sinar = useMemo(() => NYALA_PULAU.map((p) => bahanSinar(p.warna, 1.5, 0.75)), []);
  const kertas = useMemo(() => bahanKertas(), []);
  useEffect(() => () => [...sinar, kertas].forEach((m) => m.dispose()), [sinar, kertas]);
  const kecil = useMemo(() => {
    const rnd = makeRng(312);
    return NYALA_PULAU.flatMap((p, i) => Array.from({ length: PER_PULAU }, () => ({ i, x: p.x + (rnd() - 0.5) * 6, z: p.z + (rnd() - 0.5) * 6, y: 4 + rnd() * 5, v: 0.18 + rnd() * 0.16, f: rnd() * 6.28, s: 0.9 + rnd() * 0.7 })));
  }, []);
  const ref = useRef(null);
  const usia = useRef(NYALA_PULAU.map(() => 0));
  const o = useMemo(() => new THREE.Object3D(), []);
  const terang = useRef(new Float32Array(NYALA_PULAU.length));
  const titik = useMemo(() => NYALA_PULAU.map((p) => ({ p: [p.x, 1.8, p.z], w: p.warna, u: 11 })), []);
  const mesh = useRef([]);
  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = detak(clock);
    const aktif = malamSenja(S);
    NYALA_PULAU.forEach((p, i) => {
      const on = aktif && i < S.pulau;
      nyala.current[i] = halus(nyala.current[i], on ? 1 : 0, on ? 1.4 : 2.5, dt);
      usia.current[i] = on ? usia.current[i] + (isMotionOff() ? 60 : dt) : 0;
      // Dari dalam atau dekat sekali, tiangnya menipis supaya tidak menyilaukan.
      const j = Math.min(1, Math.max(0, (Math.hypot(camera.position.x - p.x, camera.position.z - p.z) - 2.4) / 3.6));
      sinar[i].uniforms.uK.value = j * nyala.current[i] * (0.92 + 0.08 * Math.sin(t * 1.3 + i));
      terang.current[i] = j * nyala.current[i] * 0.4;
      mesh.current[i].visible = nyala.current[i] > 0.01;
    });
    ref.current.visible = aktif && S.pulau > 0;
    kecil.forEach((k, n) => {
      const u = usia.current[k.i];
      const y = Math.min(k.y, 0.6 + u * k.v * 2.2);
      o.position.set(k.x + 0.5 * Math.sin(t * 0.13 + k.f), y + 0.12 * Math.sin(t * 0.5 + k.f), k.z + 0.5 * Math.cos(t * 0.11 + k.f));
      o.scale.setScalar(u > 0 ? k.s * 1.5 * Math.min(1, u) : 0.0001);
      o.rotation.y = k.f + t * 0.1;
      o.updateMatrix();
      ref.current.setMatrixAt(n, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    kertas.uniforms.uT.value = t;
  });
  return (
    <>
      {NYALA_PULAU.map((p, i) => (
        <mesh key={p.id} ref={(m) => (mesh.current[i] = m)} geometry={TIANG_GEO} material={sinar[i]} position={[p.x, 0, p.z]} scale={[1.3, 34, 1.3]} userData={SOFT} raycast={ayem} visible={false} />
      ))}
      <instancedMesh ref={ref} args={[KERTAS_GEO, kertas, kecil.length]} frustumCulled={false} userData={SOFT} raycast={ayem} visible={false} />
      <Pendar titik={titik} terang={terang} />
    </>
  );
}

// ------------------------------------------------------------ Pohon Terakhir mekar

/** Hadiah: karcis penuh dan cerita terakhir tamat. */
export const mekar = () => penuh() && tamatSenja();
const BUNGA = 900;
const LURUH = 620; // sepertiganya sudah rebah di tanah
/** Bunga aprikot di sekeliling tajuk Pohon Terakhir; hanya menambah, pohonnya sendiri tidak disentuh. */
export function PohonMekar() {
  const senja = useSyncExternalStore(subscribeSenja, () => tamatSenja());
  const karcis = useSyncExternalStore(subscribeKarcis, penuh);
  const malam = useSyncExternalStore(subscribeMalam, () => getMalam().bunga);
  const on = (senja && karcis) || malam;
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(2611);
    const pos = [];
    const acak = [];
    for (let i = 0; i < BUNGA + LURUH; i++) {
      const luruh = i >= BUNGA;
      const a = rnd() * 6.283;
      const c = rnd() * 1.5 - 0.5;
      const s = Math.sqrt(Math.max(0, 1 - c * c));
      const r = luruh ? 0.5 + rnd() * 1.6 : 1;
      const tanah = luruh && i % 3 === 0;
      const tebal = 0.55 + 0.52 * Math.sqrt(rnd());
      if (luruh) pos.push(Math.cos(a) * r * 1.5, tanah ? 0.035 : 4 * rnd(), Math.sin(a) * r * 1.5);
      else pos.push(Math.cos(a) * s * 1.95 * tebal, 3.75 + c * 1.12 * tebal, Math.sin(a) * s * 1.95 * tebal);
      acak.push(rnd(), rnd(), tanah ? 2 : luruh ? 1 : 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aR', new THREE.Float32BufferAttribute(acak, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uT: { value: 0 }, uS: { value: 800 } },
      vertexShader: `attribute vec3 aR; uniform float uT, uS; varying vec3 vR; varying float vP;
        void main() { vec3 p = position; vR = aR; vP = aR.x * 6.28 + uT * (aR.z > 0.5 && aR.z < 1.5 ? 1.4 : 0.0);
          if (aR.z > 0.5 && aR.z < 1.5) { p.y = mod(p.y - uT * (0.22 + 0.16 * aR.x), 4.0) + 0.05; p.x += 0.3 * sin(uT * 0.8 + aR.y * 6.3); p.z += 0.3 * cos(uT * 0.7 + aR.x * 6.3); }
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min((aR.z > 0.5 ? 0.1 : 0.21 + 0.1 * aR.y) * uS / max(0.3, -mv.z), 90.0); }`,
      fragmentShader: `varying vec3 vR; varying float vP;
        void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); float a = atan(q.y, q.x) + vP;
          float lima = 0.62 + 0.34 * abs(cos(a * 2.5)); if (r > lima) discard;
          vec3 c = mix(vec3(1.0, 0.6, 0.55), vec3(0.88, 0.2, 0.3), vR.y * 0.75 + 0.25 * smoothstep(0.3, 0.0, r)); if (vR.z < 0.5 && r < 0.17) c = vec3(0.95, 0.72, 0.3);
          gl_FragColor = vec4(c * (0.8 + 0.2 * r) , 1.0);
          #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame(({ clock, size, viewport, camera }) => {
    if (!on) return;
    mat.uniforms.uT.value = detak(clock);
    mat.uniforms.uS.value = (size.height * viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  });
  return on ? <points geometry={geo} material={mat} userData={SOFT} raycast={ayem} /> : null;
}

// ------------------------------------------------------------ cerita

/** Mimpi sedang berjalan: Terminal Senja menunggu sampai ceritanya selesai. */
const mimpiJalan = () => {
  const { at, usai } = getMimpi();
  return at >= 0 && !usai && at < LANGKAH_MIMPI.length - 1;
};
const pusat = { x: TERRACE.x, z: TERRACE.z };
export function CeritaSenja() {
  const S = useSyncExternalStore(subscribeSenja, getSenja);
  const telapak = useMemo(() => telapakSenja(), []);
  const jeda = useRef(0);
  const [padat, setPadat] = useState(true);
  const [dekat] = useCerita({
    id: 'senja', pusat, jauh: 11, langkah: LANGKAH_SENJA, get: getSenja, set: setSenja, sampai: sampaiSenja,
    boleh: () => !mimpiJalan() && !getMimpi().teks,
    tiap(x, y, z, dt, play) {
      setPadat(mimpiJalan());
      const s = getSenja();
      if (!lewatSenja('lepas') || s.pulau >= NYALA_PULAU.length || s.teks) {
        jeda.current = 0.6;
        return;
      }
      jeda.current -= dt;
      if (jeda.current > 0) return;
      jeda.current = 1.5;
      const P = NYALA_PULAU[s.pulau];
      play('angklung', x + (P.x - x) * 0.15, 1, z + (P.z - z) * 0.15, P.nada, 0.9);
      setSenja({ pulau: s.pulau + 1 });
      kabari(P.nama, `${s.pulau + 1} dari ${NYALA_PULAU.length} menyala.`);
    },
    tiba(T, play) {
      if (T.id === 'tiba') setMimpi({ usai: true, teks: null });
      if (T.id === 'lepas') window.dispatchEvent(new CustomEvent('arme:toleh', { detail: { x: -12, z: 18, t: 2.4 } }));
      if (T.id === 'menyala') play('gong', T.x, 1, T.z, 'gong', 0.9);
      if (T.id === 'papan')
        setTimeout(() => (penuh() ? kabari('Pohon Terakhir mekar', 'Kartu kenangan perjalananmu ada di Buku Perjalanan.') : kabari('Kartu kenanganmu sudah jadi', 'Buka Buku Perjalanan. Penuhi karcismu, dan pohon di kota akan mekar.')), 5200);
    },
  });
  // Lentera dilepas lewat ajakan E (TamanPeta).
  useEffect(() => {
    const lepas = () => {
      if (!bolehLepas()) return;
      setSenja({ lepas: true, teks: null });
    };
    window.addEventListener('arme:lepas-lentera', lepas);
    return () => window.removeEventListener('arme:lepas-lentera', lepas);
  }, []);
  return (
    <group userData={SOFT}>
      <LenteraCerita />
      <PulauMenyala />
      <PohonMekar />
      {dekat && (
        <>
          {!padat && <Penuntun at={S.at} langkah={LANGKAH_SENJA} telapak={telapak} tutup={bolehLepas(S)} />}
          <JamCerita aktif={malamSenja(S)} jam={19.2} perlu={belumMalam} set={setSenja} />
        </>
      )}
    </group>
  );
}
