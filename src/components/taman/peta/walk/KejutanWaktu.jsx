/**
 * Yang datang dan pergi: kunang-kunang (malam), kabut (pagi), genangan dan kodok
 * (hujan), layangan titipan yang jatuh, dan dua batang kayu untuk duduk.
 */
import React, { useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playSfx } from '../../../../lib/townSfx';
import { WATER_Y, islandGroundY } from '../PetaIsland';
import { hujan } from '../cuaca';
import { nightOf, townHour, useTownHour } from '../dayClock';
import { LAYANG_BIRU_GEO, LAYANG_MAT } from '../linimasa/WargaBandung';
import { BadanKodok } from './BadanKodok';
import { KAYU } from './bangku';
import { pantai, sedangAda, temukan } from './jelajah';
import { pasang, useDekat } from './pasang';
import { LAYANG_JATUH, getTitipan, pungut, subscribeTitipan } from './titipan';
import TitipanKota from './TitipanKota';
import { sampleSdf } from './walkGrid';

const DIAM = { walkIgnore: true, noBatch: true, noCast: true };
const noRay = () => null;
const _v = new THREE.Vector3();
const _o = new THREE.Object3D();

/** Titik cahaya bulat lembut; dipakai kunang-kunang dan kabut. */
function lembut(tengah) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(255,255,255,${tengah})`);
  g.addColorStop(0.35, `rgba(255,255,255,${tengah * 0.42})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function Kunang({ bus, lite }) {
  const K = useMemo(() => pasang('kunang'), []);
  const cek = useDekat(bus, K, 2.6, 7);
  const ref = useRef(null);
  const kumpul = useRef(0);
  const n = lite ? 54 : 90;
  const bibit = useMemo(() => Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), Math.random()]), [n]);
  const [geo, tex] = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return [g, lembut(1)];
  }, [n]);
  useFrame(({ clock }, dt) => {
    const D = cek(dt);
    if (D.baru) {
      temukan('kunang');
      playSfx('chime');
    }
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    // Didekati: pelan-pelan mengitari pengunjung.
    kumpul.current += ((D.on ? 1 : 0) - kumpul.current) * Math.min(1, dt * 0.7);
    const k = kumpul.current;
    const p = bus.pose ?? K;
    const pos = geo.attributes.position;
    const col = geo.attributes.color;
    bibit.forEach(([a, b, c, d], i) => {
      const w = a * 6.28 + t * (0.12 + 0.16 * b);
      const x0 = K.x + Math.cos(a * 6.28 + 0.5 * Math.sin(t * 0.3 + d * 9)) * (0.5 + 2.9 * c);
      const z0 = K.z + Math.sin(a * 6.28 + 0.5 * Math.cos(t * 0.27 + d * 7)) * (0.5 + 2.4 * c);
      const r = 0.95 + 1.1 * c;
      const x = x0 + (p.x + Math.cos(w) * r - x0) * k;
      const z = z0 + (p.z + Math.sin(w) * r - z0) * k;
      pos.setXYZ(i, x, islandGroundY(x0, z0) + 0.18 + 1.0 * b + 0.12 * Math.sin(t * 0.9 + d * 20), z);
      const nyala = 0.2 + 0.8 * Math.max(0, Math.sin(t * (0.9 + 0.5 * d) + c * 30)) ** 1.5;
      col.setXYZ(i, 0.95 * nyala, 1.0 * nyala, 0.36 * nyala);
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false} raycast={noRay} userData={DIAM}>
      <pointsMaterial map={tex} vertexColors size={0.2} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
    </points>
  );
}

const KABUT = Array.from({ length: 44 }, (_, i) => {
  // Paling tebal di atas air, menipis ke darat.
  const deg = 316 + (i / 43) * 50 + Math.sin(i * 7.3) * 3;
  const p = pantai(deg, 19.4 + ((i * 0.618) % 1) * 7);
  const s = 3.4 + ((i * 0.77) % 1) * 2.6;
  // Tepi bawahnya sudah pudar sebelum menyentuh air, jadi tidak ada garis potong.
  return { ...p, y: s * 0.3 + ((i * 0.37) % 1) * 0.7, s, f: i * 1.7 };
});
/** Tirai kabut di atas laut utara: menutup cakrawala, pudar di semua tepinya. */
const TIRAI = [24.5, 30].map((r) => new THREE.CylinderGeometry(r, r, 7, 48, 1, true, Math.PI - 0.4, 1.5));
function tirai() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const x = c.getContext('2d');
  const d = x.createImageData(128, 64);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 128; i++) {
      const u = Math.min(1, Math.min(i, 127 - i) / 40);
      const v = 1 - j / 63; // 0 di bawah
      const a = u * u * (3 - 2 * u) * Math.min(1, v / 0.3) * Math.max(0, 1 - Math.max(0, v - 0.42) / 0.58) ** 1.6;
      d.data.set([255, 255, 255, Math.round(255 * a)], (j * 128 + i) * 4);
    }
  x.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}
function Kabut({ bus, lite, jam }) {
  const layar = useMemo(() => tirai(), []);
  const K = useMemo(() => pasang('kabut'), []);
  const cek = useDekat(bus, K, 2.4, 6);
  const tex = useMemo(() => lembut(0.95), []);
  const refs = useRef([]);
  // Datang jam lima, menipis menjelang jam delapan.
  const tebal = Math.min(1, (jam - 5) * 4, (8 - jam) * 1.4);
  const list = lite ? KABUT.filter((_, i) => i % 2 === 0) : KABUT;
  useFrame(({ clock, camera }, dt) => {
    if (cek(dt).baru) temukan('kabut');
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    list.forEach((q, i) => {
      const m = refs.current[i];
      if (!m) return;
      m.position.set(q.x + 0.5 * Math.sin(t * 0.09 + q.f), Math.max(WATER_Y, islandGroundY(q.x, q.z)) + q.y, q.z + 0.4 * Math.cos(t * 0.07 + q.f));
      // Tersibak di dekat kamera, supaya tidak memutihkan layar.
      const d = _v.copy(m.position).distanceTo(camera.position);
      m.material.opacity = 0.72 * tebal * THREE.MathUtils.smoothstep(d, 0.9, 3.2);
    });
  });
  return (
    <group userData={DIAM}>
      {TIRAI.map((g, i) => (
        <mesh key={`t${i}`} geometry={g} position={[0, WATER_Y + 1.7, 0]} rotation={[0, i * 0.12, 0]} raycast={noRay} renderOrder={2 - i}>
          <meshBasicMaterial map={layar} color="#f3e6e0" transparent opacity={0.88 * tebal} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {list.map((q, i) => (
        <sprite key={i} renderOrder={3} ref={(el) => (refs.current[i] = el)} scale={[q.s * 1.5, q.s * 0.62, 1]} raycast={noRay}>
          <spriteMaterial map={tex} color="#f6ece8" transparent opacity={0} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </group>
  );
}

/** Genangan di tanah lapang, dan kodok yang keluar bermain di sekitarnya. */
function cariGenangan(grid) {
  const out = [];
  for (let i = 0; i < 260 && out.length < 15; i++) {
    const a = i * 2.39996;
    const r = 4.6 + 10 * Math.sqrt((i * 0.618034) % 1);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const s = 0.26 + 0.22 * ((i * 0.37) % 1);
    if (sampleSdf(grid, x, z) < s + 0.12) continue;
    const y = islandGroundY(x, z);
    if ([0, 1.57, 3.14, 4.71].some((q) => Math.abs(islandGroundY(x + Math.cos(q) * s, z + Math.sin(q) * s) - y) > 0.012)) continue;
    if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 1.7)) continue;
    out.push({ x, y, z, s, r: a });
  }
  return out;
}
const PIPIH = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2);
{
  // Tepi genangan bergelombang, bukan lingkaran sempurna.
  const p = PIPIH.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 0.84 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5);
    p.setXYZ(i, p.getX(i) * k, 0, p.getZ(i) * k * 0.72);
  }
}
function Genangan({ bus, lite }) {
  const isi = useRef({ grid: null, list: [], v: 0 });
  const air = useRef(null);
  const mat = useRef(null);
  const kodok = useRef([]);
  const lompat = useRef([]);
  const nKodok = lite ? 5 : 8;
  useFrame(({ clock }, dt) => {
    const S = isi.current;
    const grid = bus.jalan?.grid;
    const mau = hujan();
    // Genangan mengering jauh lebih lambat daripada hujannya reda.
    S.v += (mau - S.v) * Math.min(1, dt * (mau > S.v ? 0.35 : 0.02));
    const ada = S.v > 0.03 && grid?.ready;
    air.current.visible = Boolean(ada);
    if (ada && S.grid !== grid.sdf) {
      S.grid = grid.sdf;
      S.list = cariGenangan(grid);
      S.list.forEach((q, i) => {
        _o.position.set(q.x, q.y + 0.016, q.z);
        _o.rotation.set(0, q.r, 0);
        _o.scale.set(q.s, 1, q.s);
        _o.updateMatrix();
        air.current.setMatrixAt(i, _o.matrix);
      });
      air.current.count = S.list.length;
      air.current.instanceMatrix.needsUpdate = true;
    }
    if (mat.current) {
      mat.current.opacity = 0.72 * Math.min(1, S.v * 1.4);
      // Pantulan langit kelabu; malam hampir gelap.
      mat.current.emissiveIntensity = 0.06 + 0.3 * (1 - nightOf(townHour()));
    }
    const t = clock.elapsedTime;
    const p = bus.pose;
    for (let i = 0; i < nKodok; i++) {
      const g = kodok.current[i];
      const q = S.list[(i * 2) % Math.max(1, S.list.length)];
      if (!g) continue;
      g.visible = Boolean(ada && q && mau > 0.3);
      if (!g.visible) continue;
      let L = lompat.current[i];
      if (!L || L.q !== q) {
        const a = i * 2.2;
        const x = q.x + Math.cos(a) * q.s * 1.15;
        const z = q.z + Math.sin(a) * q.s * 1.15;
        L = lompat.current[i] = { q, a, x, z, x0: x, z0: z, u: 1, jeda: 1 + i * 0.7 };
      }
      L.jeda -= dt;
      const dekat = p && Math.hypot(p.x - L.x, p.z - L.z) < 0.75;
      if (L.u >= 1 && (L.jeda <= 0 || dekat) && !isMotionOff()) {
        // Melompat menyusur tepi genangannya; kalau didekati, ke seberang.
        L.a += dekat ? Math.PI * 0.8 : (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.7);
        L.x0 = L.x;
        L.z0 = L.z;
        L.x = q.x + Math.cos(L.a) * q.s * 1.15;
        L.z = q.z + Math.sin(L.a) * q.s * 1.15;
        L.u = 0;
        L.jeda = 1.6 + Math.random() * 3.6;
        if (p && Math.hypot(p.x - L.x, p.z - L.z) < 2.2) playSfx('splash');
      }
      L.u = Math.min(1, L.u + dt * 2.7);
      const x = L.x0 + (L.x - L.x0) * L.u;
      const z = L.z0 + (L.z - L.z0) * L.u;
      g.position.set(x, islandGroundY(x, z) + 0.01 + Math.sin(L.u * Math.PI) * 0.24, z);
      if (L.u < 1) g.rotation.y = Math.atan2(L.x - L.x0, L.z - L.z0);
      g.scale.setScalar(0.62 + 0.1 * (i % 3) + (L.u >= 1 ? 0.014 * Math.sin(t * 3 + i) : 0));
    }
  });
  return (
    <group userData={DIAM}>
      <instancedMesh ref={air} args={[PIPIH, undefined, 15]} frustumCulled={false} raycast={noRay} visible={false} receiveShadow>
        <meshStandardMaterial ref={mat} color="#8b9aa8" emissive="#8fa0b0" roughness={0.05} metalness={0.15} envMapIntensity={1.4} transparent opacity={0} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </instancedMesh>
      {Array.from({ length: nKodok }, (_, i) => (
        <group key={i} ref={(el) => (kodok.current[i] = el)} visible={false}>
          <BadanKodok />
        </group>
      ))}
    </group>
  );
}

const HINT_LAYANG = { walkIgnore: true, noBatch: true, walkHint: 'Ambil layangan' };
const EKOR = [0.1, 0.24, 0.38, 0.52, 0.66];
function LayangJatuh() {
  const { layangan } = useSyncExternalStore(subscribeTitipan, getTitipan);
  if (layangan !== 'dicari') return null;
  const { x, z } = LAYANG_JATUH;
  return (
    <group
      position={[x, islandGroundY(x, z) + 0.17, z]}
      rotation={[0, Math.atan2(-x, -z) + 0.4, 0]}
      userData={HINT_LAYANG}
      onClick={(e) => {
        e.stopPropagation();
        playSfx('paperSlide');
        pungut('layangan');
      }}
    >
      <mesh>
        <sphereGeometry args={[0.45, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh geometry={LAYANG_BIRU_GEO} material={LAYANG_MAT} rotation={[-0.95, 0, 0.35]} scale={1.15} castShadow />
      {EKOR.map((d, i) => (
        <mesh key={d} position={[-0.18 - d * 0.75, -0.13, 0.3 + 0.1 * Math.sin(i * 1.6)]} rotation={[-1.35, 0, i * 0.9]}>
          <planeGeometry args={[0.1, 0.06]} />
          <meshStandardMaterial color="#d8ecf4" side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** Batang hanyut: beralur memanjang, sedikit bengkok. */
function kayuGeo() {
  const g = new THREE.CylinderGeometry(0.14, 0.165, 1.25, 22, 9, true).toNonIndexed();
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const alur = Math.sin(a * 9 + y * 1.4) * 0.5 + Math.sin(a * 17 - y * 2.2) * 0.3;
    const k = 1 + 0.075 * alur;
    p.setXYZ(i, x * k + 0.03 * Math.sin(y * 3.1), y, z * k);
    c.set('#5c4634').lerp(TERANG, 0.36 + 0.5 * alur);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g.rotateZ(Math.PI / 2);
}
const TERANG = new THREE.Color('#b79d7e');
const BATANG = kayuGeo();
const RANTING = new THREE.CylinderGeometry(0.035, 0.05, 0.24, 8);
const KAYU_MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.95, flatShading: true });
const RANTING_MAT = new THREE.MeshStandardMaterial({ color: '#86694c', roughness: 0.95 });
const UJUNG = new THREE.CircleGeometry(0.145, 14);
const UJUNG_MAT = new THREE.MeshStandardMaterial({ color: '#d8bd94', roughness: 0.9 });

export default function KejutanWaktu({ bus, lite }) {
  const jam = useTownHour();
  return (
    <>
      {sedangAda({ jam: [18.5, 29] }, jam) && <Kunang bus={bus} lite={lite} />}
      {sedangAda({ jam: [5, 8] }, jam) && <Kabut bus={bus} lite={lite} jam={jam} />}
      <Genangan bus={bus} lite={lite} />
      <LayangJatuh />
      <TitipanKota />
      {KAYU.map((b) => (
        <group key={b.id} position={[b.x, islandGroundY(b.x, b.z) + 0.14, b.z]} rotation={[0, Math.atan2(b.ux, b.uz), 0]}>
          <mesh geometry={BATANG} material={KAYU_MAT} castShadow receiveShadow />
          <mesh geometry={RANTING} material={RANTING_MAT} position={[0.42, 0.17, -0.04]} rotation={[-0.3, 0, -0.5]} castShadow />
          <mesh geometry={UJUNG} material={UJUNG_MAT} position={[0.626, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          <mesh geometry={UJUNG} material={UJUNG_MAT} position={[-0.626, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
        </group>
      ))}
    </>
  );
}
