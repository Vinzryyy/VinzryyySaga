/**
 * Kompleks Menara Jam di ruangan: model Blender yang sama dengan di Peta
 * (dua yagura kembar, honden kecil berlentera, platform batu), diskalakan
 * ke ukuran manusia. Dibangun scripts/blender/menara_jam.py; oklusi ambien
 * Cycles sudah dipanggang ke teksturnya.
 *
 * Delapan dial dipisah per muka saat dimuat (mesh Dials di GLB satu
 * potong): dua dial depan menunjukkan "waktu Eli" (hitung mundur ulang
 * tahun di yagura kiri, roda kalender di yagura kanan), enam lainnya jam
 * WIB seperti di Peta. Dial depan bisa diklik (kartu penjelasan).
 *
 * Lonceng di yagura kiri berayun pelan, kencang di menit pertama tiap jam,
 * dan bisa diklik untuk dibunyikan (suara sintesis, sama dengan bel jam).
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GLB_URL, TEX_URL, drawClockFace, prepareGeometries } from '../peta/MenaraJamModel';
import { useTownHour } from '../peta/dayClock';
import { SITE_CONFIG } from '../../../config/siteConfig';
import {
  dayOfYearFromMMDD,
  playBellStrike,
  useImportantDatesMMDD,
  useSeitansaiCountdown,
  wibTodayIso,
} from '../r4/utils';
import { drawCalendarFace, drawCountdownFace, useFaceTexture } from './dials';
import { TOWER_SCALE } from './layout';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Pisahkan mesh Dials (8 cakram) per muka: depan kiri → hitung mundur,
 * depan kanan → kalender, sisanya jam. Geometri baru (milik ruangan ini).
 */
function splitDials(src) {
  const g = src.index ? src.toNonIndexed() : src;
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const buckets = { countdown: [], calendar: [], clock: [] };
  for (let t = 0; t < pos.count; t += 3) {
    _a.fromBufferAttribute(pos, t);
    _b.fromBufferAttribute(pos, t + 1);
    _c.fromBufferAttribute(pos, t + 2);
    const cx = (_a.x + _b.x + _c.x) / 3;
    const n = _b.sub(_a).cross(_c.sub(_a)).normalize();
    const front = n.z > 0.7;
    buckets[front ? (cx < 0 ? 'countdown' : 'calendar') : 'clock'].push(t);
  }
  const out = {};
  for (const [key, tris] of Object.entries(buckets)) {
    const p = new Float32Array(tris.length * 9);
    const u = new Float32Array(tris.length * 6);
    tris.forEach((t, k) => {
      for (let v = 0; v < 3; v++) {
        p.set([pos.getX(t + v), pos.getY(t + v), pos.getZ(t + v)], k * 9 + v * 3);
        if (uv) u.set([uv.getX(t + v), uv.getY(t + v)], k * 6 + v * 2);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    out[key] = geo;
  }
  if (g !== src) g.dispose();
  return out;
}

// Satu AudioContext untuk lonceng yang diklik (dibuat saat klik pertama).
let bellCtx = null;
function strikeBell() {
  const Ctx = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
  if (!Ctx) return;
  try {
    if (!bellCtx) bellCtx = new Ctx();
    if (bellCtx.state === 'suspended') bellCtx.resume();
    playBellStrike(bellCtx, 0.32);
  } catch {
    /* audio tidak tersedia */
  }
}

const BIRTH_MMDD = (SITE_CONFIG?.eli?.birthdateIso || '2000-06-15T00:00:00+07:00').substring(5, 10);

function useEliFaces() {
  const countdown = useSeitansaiCountdown();
  const dates = useImportantDatesMMDD();
  const todayIso = wibTodayIso();
  const cd = useFaceTexture(
    512,
    (canvas) => drawCountdownFace(canvas, countdown),
    `${countdown.daysUntil}|${countdown.isOverride}`,
  );
  const cal = useFaceTexture(
    512,
    (canvas) =>
      drawCalendarFace(canvas, {
        todayFrac: dayOfYearFromMMDD(todayIso.substring(5)),
        day: parseInt(todayIso.substring(8, 10), 10),
        month: parseInt(todayIso.substring(5, 7), 10) - 1,
        dates: dates.map((mmdd) => ({ frac: dayOfYearFromMMDD(mmdd), birthday: mmdd === BIRTH_MMDD })),
      }),
    `${todayIso}|${dates.length}`,
  );
  return { cd, cal };
}

export default function TowerComplex({ night = 0.62, hovered = null, onHover, onOut, onSelect }) {
  const gltf = useLoader(GLTFLoader, GLB_URL);
  const baked = useLoader(THREE.TextureLoader, TEX_URL);
  const geo = useMemo(() => prepareGeometries(gltf), [gltf]);
  useMemo(() => {
    baked.flipY = false;
    baked.colorSpace = THREE.SRGBColorSpace;
    baked.anisotropy = 8;
    baked.needsUpdate = true;
  }, [baked]);
  const dials = useMemo(() => splitDials(geo.Dials), [geo]);
  useEffect(() => () => Object.values(dials).forEach((g) => g.dispose()), [dials]);

  const hour = useTownHour();
  const clock = useFaceTexture(256, (canvas) => drawClockFace(canvas, hour), hour);
  const { cd, cal } = useEliFaces();

  const mats = useMemo(() => {
    const dial = (map) =>
      new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffe2b6', emissiveIntensity: 0.5, roughness: 0.55 });
    return {
      body: new THREE.MeshStandardMaterial({ map: baked, roughness: 0.88, metalness: 0 }),
      gold: new THREE.MeshStandardMaterial({ color: '#d2a24c', metalness: 0.5, roughness: 0.34, emissive: '#5a3a12', emissiveIntensity: 0.22 }),
      glow: new THREE.MeshStandardMaterial({ color: '#f2dcb2', emissive: '#ffbf72', emissiveIntensity: 1, roughness: 0.75 }),
      bell: new THREE.MeshStandardMaterial({ color: '#d2a24c', metalness: 0.5, roughness: 0.3, emissive: '#5a3a12', emissiveIntensity: 0.22 }),
      clock: dial(clock),
      countdown: dial(cd),
      calendar: dial(cal),
    };
  }, [baked, clock, cd, cal]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const onTheHour = ((hour % 1) + 1) % 1 < 1 / 60;
  const bellRef = useRef();
  const swing = useRef(0.05);
  const kick = useRef(0);
  const live = useRef({ hovered, night, onTheHour });
  useLayoutEffect(() => {
    live.current = { hovered, night, onTheHour };
  });

  useFrame((state, delta) => {
    const { hovered: hv, night: nt, onTheHour: hourly } = live.current;
    const t = state.clock.elapsedTime;
    const k = Math.min(1, delta * 4);
    // Jendela dan lentera honden: menyala senja, sedikit berkedip.
    const flicker = 0.94 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 13.1 + 1.7) * 0.03;
    mats.glow.emissiveIntensity = (0.1 + nt * 1.55) * flicker;
    const base = 0.08 + nt * 0.72;
    mats.clock.emissiveIntensity = base;
    mats.countdown.emissiveIntensity = lerp(mats.countdown.emissiveIntensity, base + (hv === 'countdown' ? 0.35 : 0), k);
    mats.calendar.emissiveIntensity = lerp(mats.calendar.emissiveIntensity, base + (hv === 'calendar' ? 0.35 : 0), k);
    mats.bell.emissiveIntensity = lerp(mats.bell.emissiveIntensity, hv === 'bell' ? 0.7 : 0.22, k);
    if (bellRef.current) {
      const target = hourly ? 0.3 : hv === 'bell' ? 0.12 : 0.05;
      swing.current = lerp(swing.current, target, Math.min(1, delta * 1.2));
      kick.current *= Math.exp(-delta * 0.9);
      const amp = swing.current + kick.current;
      bellRef.current.rotation.x = Math.sin(t * 2.2) * amp;
      bellRef.current.rotation.z = Math.sin(t * 1.6 + 1.1) * amp * 0.35;
    }
  });

  const handlers = (id) => ({
    onPointerOver: (e) => {
      e.stopPropagation();
      onHover?.(id);
    },
    onPointerOut: () => onOut?.(id),
    onClick: (e) => {
      e.stopPropagation();
      if (e.delta > 6) return; // seret, bukan klik
      if (id === 'bell') {
        kick.current = Math.min(0.55, kick.current + 0.45);
        strikeBell();
      }
      onSelect?.(id);
    },
  });

  return (
    <group scale={TOWER_SCALE}>
      <mesh geometry={geo.Body} material={mats.body} castShadow receiveShadow />
      {geo.Gold && <mesh geometry={geo.Gold} material={mats.gold} castShadow />}
      {geo.Glow && <mesh geometry={geo.Glow} material={mats.glow} />}
      <mesh geometry={dials.clock} material={mats.clock} />
      <mesh geometry={dials.countdown} material={mats.countdown} {...handlers('countdown')} />
      <mesh geometry={dials.calendar} material={mats.calendar} {...handlers('calendar')} />
      {geo.Bell && (
        <group position={geo.bellPivot}>
          <mesh ref={bellRef} geometry={geo.Bell} material={mats.bell} castShadow {...handlers('bell')} />
          {/* Kotak sentuh tak terlihat: lonceng kecil dan tinggi, mudah meleset. */}
          <mesh position={[0, -0.06, 0]} {...handlers('bell')}>
            <boxGeometry args={[0.16, 0.16, 0.16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}
