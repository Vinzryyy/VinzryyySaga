/**
 * Angin penuntun dan titik pandang di dalam Canvas (data: jelajah.js).
 *
 * `bus.tiup()` meniup kelopak di sepanjang jalan yang benar-benar bisa dilalui
 * (ruteJalan.js), mulai dari depan mata lalu berbelok ke arah tujuan. Di titik
 * pandang, nama tempat diproyeksikan ke layar dan yang paling tengah jadi
 * pilihan tujuan.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playSfx } from '../../../../lib/townSfx';
import { HIDDEN_DISCOVERY_DEFS, UNLOCK_THRESHOLD } from '../HiddenDiscoveries';
import { islandGroundY, islandWalkLimit } from '../PetaIsland';
import { DEK, bandungStand, trailAt, worldToBandung } from '../linimasa/bandung';
import { linimasaActive, linimasaSdf, stationUnder } from '../linimasa/layout';
import { WALK } from './config';
import KejutanPantai from './KejutanPantai';
import { setSiraman } from './bangku';
import Kamera from './Kamera';
import SuaraTempat from './SuaraTempat';
import { tujuanTitipan } from './titipan';
import { tujuanCerita } from '../../cerita/tempat';
import CeritaKota from '../../cerita/CeritaKota';
import { PANDANG, TEMPAT, aktif, getJelajah, kabari, kataAngin, pilihTujuan, setJelajah, tandai } from './jelajah';
import { jarakKe, petaInjak, rute, sebar } from './ruteJalan';
import { sampleSdf } from './walkGrid';

const DIAM = { walkIgnore: true, noBatch: true, noCast: true, noShadow: true };
const PANJANG = 17;
const LAJU = 3.6;
const RUANG = 0.25;
const TITIK = Math.round(PANJANG / RUANG) + 1;
const PITA = 3;
const noRay = () => null;

const KELOPAK = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.5);
  sh.bezierCurveTo(0.5, -0.2, 0.42, 0.42, 0.08, 0.5);
  sh.lineTo(0, 0.4);
  sh.lineTo(-0.08, 0.5);
  sh.bezierCurveTo(-0.42, 0.42, -0.5, -0.2, 0, -0.5);
  return new THREE.ShapeGeometry(sh, 5);
})();
const WARNA = ['#ffd9e2', '#ffc2d1', '#fff1e2', '#ffb3c4'].map((c) => new THREE.Color(c));

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();

/** Di lereng gunung, angin menempel di tengah tangga, tidak memotong tikungannya. */
const diBandung = (x, z) => {
  if (!bandungStand(x, z)) return false;
  if (islandGroundY(x, z) < 0.45) return true;
  const b = worldToBandung(x, z);
  return trailAt(b.x, b.z).d < 0.17 || Math.hypot(b.x - DEK.x, b.z - DEK.z) < 0.6;
};
/** Jalan untuk angin: daratan dan peron saja. Jembatan rel milik kereta. */
const daratan = (x, z) => Math.hypot(x, z) <= islandWalkLimit(x, z) || (linimasaActive() && (linimasaSdf(x, z) <= -0.12 || diBandung(x, z) || Boolean(stationUnder(x, z))));

/** Arah awal jalan dari sudut pandang pemain. */
function kataArah(pose, jalan) {
  const p = jalan[Math.min(jalan.length - 1, 14)];
  if (!p) return '';
  const a = Math.atan2(-(p[0] - pose.x), -(p[1] - pose.z)) - pose.yaw;
  const d = Math.atan2(Math.sin(a), Math.cos(a));
  if (Math.abs(d) < 0.6) return '';
  if (Math.abs(d) > 2.2) return 'Di belakangmu. ';
  return d > 0 ? 'Di sebelah kirimu. ' : 'Di sebelah kananmu. ';
}

/** Titik berjarak sama di sepanjang rute, melayang di atas tanah. */
function lintasan(pose, jalan) {
  const fx = -Math.sin(pose.yaw);
  const fz = -Math.cos(pose.yaw);
  const pts = [[pose.x + fx * 1.9, pose.z + fz * 1.9]];
  for (const p of jalan) if (Math.hypot(p[0] - pose.x, p[1] - pose.z) > 1.3) pts.push(p);
  // Belokan dari depan mata ke jalan dibulatkan lewat sisi, tidak menembus pemain.
  const b = pts[1];
  if (b) {
    const dx = b[0] - pose.x;
    const dz = b[1] - pose.z;
    if (dx * fx + dz * fz < 0) {
      const sisi = Math.sign(-fz * dx + fx * dz) || 1;
      pts.splice(1, 0, [pose.x - fz * sisi * 1.5 + fx * 0.5, pose.z + fx * sisi * 1.5 + fz * 0.5]);
    }
  }
  const out = [];
  let sisa = 0;
  for (let i = 0; i < pts.length - 1 && out.length < TITIK; i++) {
    const [ax, az] = pts[i];
    const dx = pts[i + 1][0] - ax;
    const dz = pts[i + 1][1] - az;
    const l = Math.hypot(dx, dz);
    let d = sisa;
    for (; d < l && out.length < TITIK; d += RUANG) out.push([ax + (dx * d) / l, 0, az + (dz * d) / l]);
    sisa = d - l;
  }
  for (const p of out) p[1] = islandGroundY(p[0], p[2]) + 0.42;
  for (let ulang = 0; ulang < 5; ulang++) {
    for (let i = 1; i < out.length - 1; i++) for (let k = 0; k < 3; k++) out[i][k] = (out[i - 1][k] + 2 * out[i][k] + out[i + 1][k]) / 4;
  }
  return out;
}

function pitaGeo(L) {
  const pos = [];
  const jauh = [];
  const idx = [];
  for (let k = 0; k < PITA; k++) {
    for (let i = 0; i < L.length; i++) {
      const a = L[Math.max(0, i - 1)];
      const b = L[Math.min(L.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      const nx = -(b[2] - a[2]) / l;
      const nz = (b[0] - a[0]) / l;
      const geser = Math.sin(i * 0.17 + k * 2.1) * 0.26 + (k - 1) * 0.2;
      const y = L[i][1] + Math.sin(i * 0.23 + k * 1.7) * 0.12 + (k - 1) * 0.09;
      const n = pos.length / 3;
      for (const t of [-1, 1]) {
        pos.push(L[i][0] + nx * geser, y + t * 0.011, L[i][2] + nz * geser);
        jauh.push(i * RUANG + k * 1.3, t);
      }
      if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aJauh', new THREE.Float32BufferAttribute(jauh, 2));
  g.setIndex(idx);
  return g;
}

function Angin({ bus, isMobile, count }) {
  const n = isMobile ? 44 : 72;
  const inst = useRef(null);
  const pita = useRef(null);
  const st = useRef({ t: -1, L: null, peta: null, sdf: null, lini: false, lewati: [] });
  const bibit = useMemo(
    () => Array.from({ length: n }, (_, i) => ({ d: (i / n) * 3.4, a: (i * 2.399) % 6.283, r: 0.12 + ((i * 7) % 11) / 26, s: 0.055 + ((i * 5) % 9) / 230, w: 2 + ((i * 3) % 7) / 3 })),
    [n],
  );
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uTenang: { value: 0 } },
        vertexShader: 'attribute vec2 aJauh; varying vec2 vJ; varying float vD; void main(){ vJ = aJauh; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
        fragmentShader: `uniform float uT, uTenang; varying vec2 vJ; varying float vD;
          void main(){
            float k = uT * ${LAJU.toFixed(1)} * 1.15 - vJ.x;
            float a = smoothstep(0.0, 0.5, k) * (1.0 - smoothstep(1.0, 5.5, k));
            a = mix(a, smoothstep(0.0, 0.6, uT) * (1.0 - smoothstep(6.0, 7.5, uT)), uTenang);
            a *= smoothstep(0.9, 2.2, vD);
            if (a < 0.01) discard;
            gl_FragColor = vec4(1.0, 0.97, 0.92, a * 0.42);
          }`,
      }),
    [],
  );
  useEffect(() => {
    for (let i = 0; i < n; i++) inst.current.setColorAt(i, WARNA[i % WARNA.length]);
    inst.current.instanceColor.needsUpdate = true;
    return () => mat.dispose();
  }, [n, mat]);

  useEffect(() => {
    const s = st.current;
    bus.tiup = () => {
      const W = bus.jalan;
      if (!W?.grid?.ready || W.ride || !bus.pose) return false;
      if (s.sdf !== W.grid.sdf || s.lini !== linimasaActive()) {
        s.sdf = W.grid.sdf;
        s.lini = linimasaActive();
        s.peta = petaInjak((x, z) => daratan(x, z) && sampleSdf(W.grid, x, z) > WALK.radius + 0.02);
      }
      const S = sebar(s.peta, bus.pose.x, bus.pose.z);
      if (!S) return false;
      // Titipan yang tujuannya sudah di depan mata tidak ditunjuk lagi.
      const antar = tujuanTitipan() ?? tujuanCerita();
      const bawa = antar && Math.hypot(antar.x - bus.pose.x, antar.z - bus.pose.z) > 2 ? antar : null;
      const T = pilihTujuan((x, z, r) => jarakKe(S, x, z, r), count >= UNLOCK_THRESHOLD ? HIDDEN_DISCOVERY_DEFS : [], s.lewati, bawa);
      if (!T) return false;
      if (T.dekat) s.lewati = [...s.lewati, T.id].slice(-4);
      const jalan = rute(S, T.x, T.z, Math.max(1.2, T.r));
      s.L = lintasan(bus.pose, jalan);
      s.t = 0;
      pita.current.geometry.dispose();
      pita.current.geometry = pitaGeo(s.L);
      playSfx('angin');
      kabari(...kataAngin(T, kataArah(bus.pose, jalan)));
      if (import.meta.env.DEV) window.__angin = { tujuan: T, L: s.L, S };
      return true;
    };
    return () => {
      bus.tiup = null;
    };
  }, [bus, count]);

  useFrame(({ camera }, dt) => {
    const s = st.current;
    const on = s.t >= 0;
    inst.current.visible = on;
    pita.current.visible = on;
    if (!on) return;
    s.t += Math.min(dt, 0.05);
    const L = s.L;
    const tenang = isMotionOff();
    mat.uniforms.uT.value = s.t;
    mat.uniforms.uTenang.value = tenang ? 1 : 0;
    const ujung = (L.length - 1) * RUANG;
    for (let i = 0; i < n; i++) {
      const b = bibit[i];
      const d = tenang ? (i / n) * ujung : (s.t - b.d) * LAJU;
      const u = d / RUANG;
      const j = Math.floor(u);
      let sk = 0;
      if (d >= 0 && j < L.length - 1) {
        const f = u - j;
        const p = L[j];
        const q = L[j + 1];
        const a = tenang ? b.a : b.a + s.t * b.w;
        _p.set(p[0] + (q[0] - p[0]) * f + Math.cos(a) * b.r, p[1] + (q[1] - p[1]) * f + Math.sin(a * 1.3) * b.r * 0.6, p[2] + (q[2] - p[2]) * f + Math.sin(a) * b.r);
        _q.setFromEuler(_e.set(a * 1.1, a * 0.7, a));
        const masuk = tenang ? Math.min(1, s.t * 2, (7.5 - s.t) * 1.5) : Math.min(1, d / 0.7);
        sk = b.s * Math.max(0, masuk) * Math.min(1, (ujung - d) / 1.2) * Math.min(1, Math.max(0, camera.position.distanceTo(_p) - 0.55) / 0.7);
      }
      inst.current.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(Math.max(sk, 1e-5))));
    }
    inst.current.instanceMatrix.needsUpdate = true;
    if (s.t > (tenang ? 7.5 : 3.4 + ujung / LAJU + 1.6)) s.t = -1;
  });

  return (
    <group userData={DIAM}>
      <instancedMesh ref={inst} args={[KELOPAK, undefined, n]} frustumCulled={false} raycast={noRay} visible={false}>
        <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
      <mesh ref={pita} material={mat} frustumCulled={false} raycast={noRay} visible={false} />
    </group>
  );
}

/** Tiba di tempat, dan nama-nama di titik pandang. */
function Pengamat({ bus }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const jeda = useRef(0);
  useEffect(() => () => setJelajah({ pandang: null, bidik: null, tujuan: null }), []);
  useEffect(() => {
    bus.ikuti = () => {
      const { bidik } = getJelajah();
      if (!bidik) return;
      setJelajah({ tujuan: { ...bidik, jenis: 'tempat' } });
      bus.tiup?.();
    };
    return () => {
      bus.ikuti = null;
    };
  }, [bus]);

  useFrame((_, dt) => {
    const p = bus.pose;
    if (!p || !bus.jalan || bus.jalan.ride) return;
    const J = getJelajah();
    jeda.current -= dt;
    if (jeda.current <= 0) {
      jeda.current = 0.2;
      for (const T of TEMPAT) {
        if (!aktif(T) || Math.hypot(T.x - p.x, T.z - p.z) > T.r) continue;
        tandai(T.id);
        if (J.tujuan?.id === T.id) setJelajah({ tujuan: null });
      }
      const P = PANDANG.find((q) => aktif(q) && Math.hypot(q.x - p.x, q.z - p.z) < q.r) ?? null;
      if (P !== J.pandang) setJelajah({ pandang: P, bidik: null });
    }

    const kotak = bus.hud.nama;
    if (!kotak) return;
    const { pandang, bidik, ketemu } = getJelajah();
    const hasil = [];
    if (pandang) {
      for (const T of TEMPAT) {
        const d = Math.hypot(T.x - p.x, T.z - p.z);
        if (!aktif(T) || d < 5) continue;
        _v.set(T.x, islandGroundY(T.x, T.z) + T.h, T.z).project(camera);
        if (_v.z > 1 || Math.abs(_v.x) > 0.92 || Math.abs(_v.y) > 0.86) continue;
        hasil.push({ T, x: ((_v.x + 1) / 2) * size.width, y: ((1 - _v.y) / 2) * size.height, c: Math.abs(_v.x) });
      }
      hasil.sort((a, b) => a.c - b.c);
    }
    const baru = hasil[0] && hasil[0].c < 0.45 ? hasil[0].T : null;
    if (baru !== bidik) setJelajah({ bidik: baru });
    // Yang paling tengah didahulukan; nama yang bertumpuk naik ke atasnya.
    const pakai = [];
    for (const h of hasil) {
      if (pakai.length >= kotak.children.length) break;
      let y = h.y;
      const tabrak = () => pakai.find((q) => Math.abs(q.x - h.x) < 132 && Math.abs(q.y - y) < 22);
      for (let ulang = 0, q = tabrak(); q && ulang < 3; ulang++, q = tabrak()) y = q.y - 23;
      // Terlalu berdesakan, atau tertutup tombol di kiri dan atas: tidak ditulis.
      if (y < 64 || tabrak() || (h.x < 170 && y < 230)) continue;
      pakai.push({ ...h, y });
    }
    for (let i = 0; i < kotak.children.length; i++) {
      const el = kotak.children[i];
      const h = pakai[i];
      const tampil = h ? 'block' : 'none';
      if (el.style.display !== tampil) el.style.display = tampil;
      if (!h) continue;
      const teks = `${ketemu.has(h.T.id) ? '●' : '○'} ${h.T.nama}`;
      if (el.firstChild.textContent !== teks) el.firstChild.textContent = teks;
      el.dataset.bidik = h.T === baru ? '1' : '0';
      el.lastChild.style.height = `${Math.max(12, hTinggi(h, hasil))}px`;
      el.style.transform = `translate(${h.x.toFixed(1)}px, ${(h.y - 20).toFixed(1)}px) translate(-50%, -100%)`;
    }
  });
  return null;
}

/** Garis dari nama ke tempatnya, lebih panjang bila namanya terdorong naik. */
const hTinggi = (h, hasil) => hasil.find((q) => q.T === h.T).y - h.y + 16;

export default function AnginJelajah({ bus, isMobile, count }) {
  useEffect(() => setSiraman(count), [count]);
  return (
    <>
      <Kamera bus={bus} />
      <SuaraTempat bus={bus} />
      <Angin bus={bus} isMobile={isMobile} count={count} />
      <Pengamat bus={bus} />
      <KejutanPantai bus={bus} isMobile={isMobile} />
      <CeritaKota />
    </>
  );
}
