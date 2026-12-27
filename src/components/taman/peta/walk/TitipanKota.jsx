/**
 * Benda kecil dari titipan warga kota: kipas penjual sate yang tersangkut di
 * dekat torii (lalu terikat di lapaknya), dan jalan semut di taman timur.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playSfx } from '../../../../lib/townSfx';
import { merge, place, roundedBox } from '../../kit/geometry';
import { paint } from '../../kit/paint';
import { islandGroundY } from '../PetaIsland';
import { LAPAK, TORII } from '../town/tataLetak';
import { KIPAS_JATUH, getTitipan, pungut, subscribeTitipan } from './titipan';

const HINT_KIPAS = { walkIgnore: true, noBatch: true, walkHint: 'Ambil kipas' };
const DIAM = { walkIgnore: true, noBatch: true };
const noRay = { raycast: () => null };
const KEEP = ['position', 'normal', 'color'];

/** Kipas anyaman bambu berpinggir hitam, gagang ke bawah, tengah daunnya di (0, 0.13). */
function kipasGeo() {
  const g = [];
  const n = 6;
  const s = 0.03;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const datar = (i + j) % 2 === 0;
      g.push(paint(place(roundedBox(datar ? s : s * 0.86, datar ? s * 0.86 : s, 0.006, 0.002), { p: [(i - (n - 1) / 2) * s, 0.13 + (j - (n - 1) / 2) * s, datar ? 0.001 : -0.001] }), datar ? '#e2bf7c' : '#c99b55'));
    }
  const h = (n * s) / 2 + 0.004;
  for (const t of [-1, 1]) {
    g.push(paint(place(roundedBox(h * 2 + 0.014, 0.014, 0.014, 0.004), { p: [0, 0.13 + t * h, 0] }), '#2b2523'));
    g.push(paint(place(roundedBox(0.014, h * 2 + 0.014, 0.014, 0.004), { p: [t * h, 0.13, 0] }), '#2b2523'));
  }
  g.push(paint(place(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 8), { p: [0, 0.02, 0.008] }), '#8f5a31'));
  return merge(g, KEEP);
}

function Kipas({ jatuh }) {
  const geo = useMemo(() => kipasGeo(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const g = useRef(null);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    // Tertiup sebentar-sebentar, seperti mau terbang lagi.
    const embus = Math.max(0, Math.sin(t * 0.9)) ** 3;
    g.current.rotation.z = jatuh ? 0.5 + embus * 0.07 * Math.sin(t * 13) : 0.06 * Math.sin(t * 1.7);
  });
  if (jatuh) {
    const { x, z } = KIPAS_JATUH;
    return (
      <group
        position={[x, islandGroundY(x, z) + 0.06, z]}
        rotation={[0, TORII.rot + 0.25, 0]}
        userData={HINT_KIPAS}
        onClick={(e) => {
          e.stopPropagation();
          playSfx('paperSlide');
          pungut('kipas');
        }}
      >
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.32, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <group rotation={[-0.42, 0, 0]}>
          <mesh ref={g} geometry={geo} castShadow>
            <meshStandardMaterial vertexColors roughness={0.8} />
          </mesh>
        </group>
      </group>
    );
  }
  const L = LAPAK[1];
  // Tergantung terbalik pada talinya, di tiang depan lapaknya.
  return (
    <group position={[L.pos[0], islandGroundY(L.pos[0], L.pos[2]), L.pos[2]]} rotation={[0, L.rot, 0]}>
      <group ref={g} position={[-0.47, 0.72, 0.186]} scale={0.55}>
        <mesh position={[0, -0.06, 0]} userData={DIAM} {...noRay}>
          <cylinderGeometry args={[0.003, 0.003, 0.12, 5]} />
          <meshStandardMaterial color="#d8694e" />
        </mesh>
        <mesh geometry={geo} position={[0, -0.21, 0]} rotation={[Math.PI, 0, 0]} userData={DIAM} castShadow {...noRay}>
          <meshStandardMaterial vertexColors roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

// Jalan semut: garis berkelok di depan pengamatnya (x, z), dari lubang ke jagung.
const JALAN = new THREE.CatmullRomCurve3([[9.72, 3.5], [9.84, 3.42], [9.98, 3.52], [10.2, 3.4], [10.42, 3.52], [10.66, 3.42]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const _o = new THREE.Object3D();
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
function semutGeo() {
  const b = (r, z, y = 0.006) => paint(place(new THREE.SphereGeometry(r, 7, 5), { p: [0, y, z] }), '#3a2320');
  const g = [b(0.0058, -0.011), b(0.004, 0), b(0.005, 0.0095, 0.007)];
  for (const t of [-1, 1]) for (const k of [-1, 0, 1]) g.push(paint(place(roundedBox(0.012, 0.0012, 0.0012, 0.0004), { p: [t * 0.007, 0.004, k * 0.004], r: [0, k * -0.5 * t, t * -0.45] }), '#3a2320'));
  return merge(g, KEEP);
}
function JalanSemut({ dua }) {
  const semut = useRef(null);
  const jagung = useRef(null);
  const n = dua ? 44 : 26;
  const [G, J] = useMemo(() => [semutGeo(), paint(place(new THREE.SphereGeometry(0.011, 10, 8), { s: [1, 0.8, 1.15] }), '#f4c338')], []);
  useEffect(
    () => () => {
      G.dispose();
      J.dispose();
    },
    [G, J],
  );
  const jam = useRef(0);
  const taruh = (t) => {
    for (let i = 0; i < n; i++) {
      // Sesudah pesannya sampai: dua jalur, berangkat dan pulang.
      const pulang = dua && i % 2 === 1;
      const u = (((i + 0.35 * Math.sin(i * 4.7)) / n + t * 0.021) % 1 + 1) % 1;
      const k = pulang ? 1 - u : u;
      JALAN.getPointAt(k, _p);
      JALAN.getTangentAt(k, _t);
      const arah = pulang ? -1 : 1;
      const geser = (dua ? 0.016 : 0) * arah + 0.004 * Math.sin(i * 2.3 + t * 2);
      _o.position.set(_p.x + _t.z * geser, 0, _p.z - _t.x * geser);
      _o.position.y = islandGroundY(_o.position.x, _o.position.z) + 0.014;
      _o.rotation.set(0, Math.atan2(_t.x * arah, _t.z * arah) + 0.16 * Math.sin(t * 7 + i), 0);
      _o.scale.setScalar(1.25);
      _o.updateMatrix();
      semut.current.setMatrixAt(i, _o.matrix);
      if (i === 1 || (dua && i === 23)) {
        // Sebutir jagung di atas punggung, bergoyang.
        _o.position.y += 0.022;
        _o.rotation.z = 0.2 * Math.sin(t * 6);
        _o.updateMatrix();
        jagung.current.setMatrixAt(i === 1 ? 0 : 1, _o.matrix);
      }
    }
    semut.current.instanceMatrix.needsUpdate = true;
    jagung.current.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => {
    taruh(jam.current);
    semut.current.computeBoundingSphere();
  });
  useFrame(({ camera }, dt) => {
    // Hanya terlihat dari dekat: di luar itu tidak dihitung.
    const dekat = Math.hypot(camera.position.x - 10.1, camera.position.z - 3.5) < 6;
    semut.current.visible = jagung.current.visible = dekat;
    if (!dekat || isMotionOff()) return;
    jam.current += Math.min(dt, 0.05);
    taruh(jam.current);
  });
  return (
    <>
      <instancedMesh key={n} ref={semut} args={[G, undefined, n]} userData={DIAM} frustumCulled={false} {...noRay}>
        <meshStandardMaterial vertexColors roughness={0.6} />
      </instancedMesh>
      <instancedMesh key={`j${n}`} ref={jagung} args={[J, undefined, dua ? 2 : 1]} userData={DIAM} frustumCulled={false} {...noRay}>
        <meshStandardMaterial vertexColors roughness={0.45} />
      </instancedMesh>
    </>
  );
}

export default function TitipanKota() {
  const { kipas, semut } = useSyncExternalStore(subscribeTitipan, getTitipan);
  return (
    <>
      {kipas === 'dicari' && <Kipas key="jatuh" jatuh />}
      {kipas === 'selesai' && <Kipas key="ikat" />}
      <JalanSemut dua={semut === 'selesai'} />
    </>
  );
}
