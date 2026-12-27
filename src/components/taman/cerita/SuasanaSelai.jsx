/**
 * Yang hidup di Dapur Selai: api tungku, selai yang meletup di panci, sendok
 * yang berputar sendiri, uap, dan orang yang lewat di balik jendela.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { createFigure, disposeFigure, figureMaterial } from '../kit/figureKit';
import { poseBreath, poseLook, poseReset, poseWalk, poseWave } from '../kit/figureMotion';
import { makeRng } from '../kit/rng';
import { letup } from './bunyiRumah';
import { PANCI } from './dapurSelai';
import { Uap, kanvas, kembang, pakaiPola, sejak, tegel } from './SuasanaRumah';
import { useBahanPola } from './SuasanaTetangga';

const noRay = { raycast: () => null };
const _o = new THREE.Object3D();
const N = 16;

/** Tegel kunci krem dan oranye, satu motif di seluruh lantai. */
export function LantaiDapur({ geo, map }) {
  const buat = useMemo(() => () => {
    const t = tegel();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.4 });
    pakaiPola(m, t, 'vPola.xz / 0.30', 'pola = mix(pola, vec3(0.93, 0.74, 0.44), 0.34);');
    return [m, t];
  }, [map]);
  return <mesh geometry={geo} material={useBahanPola(buat)} receiveShadow {...noRay} />;
}
export function GordenPendek({ geo, map }) {
  const buat = useMemo(() => () => {
    const t = kembang();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide });
    pakaiPola(m, t, 'vPola.zy / 0.24');
    return [m, t];
  }, [map]);
  return <mesh geometry={geo} material={useBahanPola(buat)} receiveShadow {...noRay} />;
}

/** Selai di panci: letupannya bertambah sebentar saat dilihat. */
export function Selai({ geo, map, penuh, sentuhRef }) {
  const letupRef = useRef(null);
  const sendok = useRef(null);
  const titik = useMemo(() => {
    const rng = makeRng(17);
    return Array.from({ length: N }, () => ({ a: rng() * 6.28, r: Math.sqrt(rng()) * 0.17, f: rng(), v: 0.45 + rng() * 0.4, u: 0.012 + rng() * 0.013 }));
  }, []);
  const bunyi = useRef(0);
  const isi = useMemo(
    () =>
      penuh &&
      kanvas(256, 256, (g) => {
        const l = g.createRadialGradient(110, 100, 10, 128, 128, 128);
        l.addColorStop(0, '#f79a34');
        l.addColorStop(0.7, '#e07420');
        l.addColorStop(1, '#983f10');
        g.fillStyle = l;
        g.fillRect(0, 0, 256, 256);
        g.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          g.strokeStyle = i % 2 ? 'rgba(255,214,130,.4)' : 'rgba(160,62,14,.28)';
          g.lineWidth = 4 + (i % 3) * 2;
          g.beginPath();
          g.arc(128, 128, 18 + i * 11, i * 1.9, i * 1.9 + 1.7);
          g.stroke();
        }
      }),
    [penuh],
  );
  useEffect(() => () => isi && isi.dispose(), [isi]);
  const muka = useRef(null);
  useFrame(({ clock }, dt) => {
    const diam = isMotionOff();
    const t = diam ? 3 : clock.elapsedTime;
    if (!penuh) return;
    sendok.current.rotation.y = -t * 0.55;
    muka.current.rotation.z = t * 0.5;
    const ramai = sejak(sentuhRef, 'panci') < 4;
    titik.forEach((b, i) => {
      const u = (t * b.v + b.f) % 1;
      const tampil = ramai || i < N / 2;
      _o.position.set(Math.cos(b.a) * b.r, 0.001, Math.sin(b.a) * b.r);
      _o.scale.setScalar(tampil && u < 0.7 ? Math.max(0.001, b.u * Math.sin((u / 0.7) * 2.1)) : 0.0001);
      _o.updateMatrix();
      letupRef.current.setMatrixAt(i, _o.matrix);
    });
    letupRef.current.instanceMatrix.needsUpdate = true;
    bunyi.current -= dt;
    if (!diam && bunyi.current < 0) {
      bunyi.current = ramai ? 0.12 + Math.random() * 0.2 : 0.8 + Math.random() * 1.8;
      letup();
    }
  });
  return (
    <group position={[PANCI.x, PANCI.y, PANCI.z]}>
      <mesh geometry={geo.PanciDapur} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.32} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, penuh ? PANCI.isi : 0.05, 0]}>
        <mesh ref={sendok} geometry={geo.SendokDapur} rotation={[0, 0.9, 0]} castShadow {...noRay}>
          <meshStandardMaterial map={map} roughness={0.7} />
        </mesh>
        {penuh && (
          <>
            <mesh ref={muka} rotation={[-Math.PI / 2, 0, 0]} receiveShadow {...noRay}>
              <circleGeometry args={[PANCI.r, 48]} />
              <meshStandardMaterial map={isi} roughness={0.38} />
            </mesh>
            <instancedMesh ref={letupRef} args={[undefined, undefined, N]} frustumCulled={false} {...noRay}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color="#f7a040" roughness={0.25} />
            </instancedMesh>
          </>
        )}
      </group>
      {penuh && [[-0.07, 0.06], [0.08, -0.05], [0, 0.12]].map(([x, z], i) => <Uap key={i} at={[x, 0.24, z]} seed={i * 3} />)}
    </group>
  );
}

/** Api di mulut tungku, dan cahayanya di lantai. */
export function Api() {
  const g = useRef(null);
  const lampu = useRef(null);
  const t = useMemo(
    () =>
      kanvas(64, 128, (c) => {
        const l = c.createRadialGradient(32, 92, 2, 32, 84, 40);
        l.addColorStop(0, 'rgba(255,246,190,1)');
        l.addColorStop(0.4, 'rgba(255,172,58,.9)');
        l.addColorStop(1, 'rgba(226,74,20,0)');
        c.fillStyle = l;
        c.beginPath();
        c.moveTo(32, 4);
        c.bezierCurveTo(40, 40, 60, 62, 54, 98);
        c.quadraticCurveTo(32, 134, 10, 98);
        c.bezierCurveTo(4, 62, 26, 44, 32, 4);
        c.fill();
      }),
    [],
  );
  useEffect(() => () => t.dispose(), [t]);
  useFrame(({ clock }) => {
    const w = isMotionOff() ? 1 : clock.elapsedTime;
    g.current.children.forEach((s, i) => s.scale.set(0.09 + 0.012 * Math.sin(w * 9 + i * 2), 0.17 + 0.05 * Math.sin(w * 7.3 + i * 1.7) + 0.02 * Math.sin(w * 17 + i), 1));
    lampu.current.intensity = 1.5 + 0.25 * Math.sin(w * 8) + 0.15 * Math.sin(w * 13.7);
  });
  return (
    <>
      <group ref={g} position={[2.1, 0.27, PANCI.z]}>
        {[-0.09, -0.03, 0.035, 0.09].map((z, i) => (
          <sprite key={z} position={[0.02 * (i % 2), 0, z]} {...noRay}>
            <spriteMaterial map={t} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        ))}
      </group>
      <pointLight ref={lampu} position={[1.8, 0.34, PANCI.z]} color="#ff9a48" distance={2.6} decay={1.6} />
    </>
  );
}

const LEWAT = [
  { spec: { body: 'medium', outfit: 'dress', top: '#5f93a8', apron: '#f4ead6', skin: '#d8b090', hair: '#3a261c', hairStyle: 'braid', shoes: '#6a4028', seed: 91 }, jeda: 0, arah: 1 },
  { spec: { body: 'stout', outfit: 'shirt', top: '#d98a4a', bottom: '#4a5a4a', skin: '#c89a74', hair: '#2a1f1a', hairStyle: 'short', seed: 92 }, jeda: 15, arah: -1 },
];
const PUTARAN = 30;
const LAJU = 0.62;
const SKALA = 2.2;
/** Satu orang lewat di jalan kampung; melambai bila kamu sedang melihat jendela. */
function OrangLewat({ spec, jeda, arah, sentuhRef }) {
  const material = useMemo(() => figureMaterial(), []);
  const fig = useMemo(() => createFigure(spec, material), [spec, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  useEffect(() => () => material.dispose(), [material]);
  const g = useRef(null);
  const st = useRef({ u: jeda * LAJU, lambai: 0, wt: 0 });
  useFrame(({ clock }, delta) => {
    const s = st.current;
    const dt = isMotionOff() ? 0 : Math.min(delta, 0.05);
    const z = arah * ((s.u % (PUTARAN * LAJU)) - 4.2) - 0.55;
    const terlihat = Math.abs(z + 0.55) < 1.7;
    const melambai = terlihat && sejak(sentuhRef, 'jendela') < 5;
    s.lambai += ((melambai ? 1 : 0) - s.lambai) * Math.min(1, dt * 5);
    s.wt = melambai ? s.wt + dt : 0;
    const jalan = 1 - 0.95 * s.lambai;
    s.u += dt * LAJU * jalan;
    g.current.visible = Math.abs(z + 0.55) < 4;
    g.current.position.z = z;
    poseReset(fig);
    poseWalk(fig, (s.u / (0.24 * SKALA)) * Math.PI, jalan, { stride: 0.36 });
    poseBreath(fig, clock.elapsedTime, spec.seed, 1, false);
    // Wajahnya menoleh ke jendela, di sisi kiri atau kanan jalannya.
    poseLook(fig, -arah * (0.35 + 0.75 * s.lambai), 0, 1);
    if (s.lambai > 0.02) poseWave(fig, s.wt, s.lambai);
  });
  return (
    <group ref={g} position={[3.75, -0.15, -9]} rotation={[0, arah > 0 ? 0 : Math.PI, 0]} scale={SKALA}>
      <primitive object={fig.mesh} />
    </group>
  );
}
export const Lewat = ({ sentuhRef }) => LEWAT.map((l) => <OrangLewat key={l.spec.seed} {...l} sentuhRef={sentuhRef} />);
