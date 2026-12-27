/**
 * Udara Pulau Bandung sehabis hujan (basahBandung.js): cakrawala yang hangat,
 * kabut tipis yang merayap di lereng, dan sisa air yang menetes dari kanopi toko.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { makeRng } from '../../kit/rng';
import { SORE, hujan } from '../cuaca';
import { townHour } from '../dayClock';
import { TOKO, bandungH, bandungInset, worldToBandung } from './bandung';
import { uNight } from './cahayaBandung';
import { basahPada, hangatPada, uAtas, uBasah, uKaki, uRiak } from './basahBandung';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const noRay = () => null;
const SIANG = new THREE.Color('#9db8cc');
const MALAM = new THREE.Color('#11152e');

/** Kepulan kabut: [x, z, tinggi di atas tanah, lebar, tebal]. */
const KABUT = [
  [-3.6, 3.6, 0.5, 4.2, 0.5], [-1.9, 3.0, 0.7, 3.4, 0.42], [1.2, 3.0, 0.6, 3.6, 0.4], [3.4, 3.2, 0.4, 3.8, 0.5], [-5.2, 2.2, 0.35, 3.2, 0.38],
  [0.2, 4.8, 0.9, 4.6, 0.34], [4.6, 1.8, 0.3, 2.8, 0.34],
];
const gambarKabut = () => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d');
  if (!g) return null;
  const rnd = makeRng(88);
  for (let i = 0; i < 46; i++) {
    const x = 34 + rnd() * 188;
    const y = 48 + (rnd() - 0.5) * 34 * (1 - Math.abs(x - 128) / 128);
    const r = 14 + rnd() * 24;
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,255,255,.17)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 256, 96);
  }
  return new THREE.CanvasTexture(c);
};

const kubahBahan = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { uK: { value: 0 }, uW: { value: new THREE.Color('#ffcf94') } },
    vertexShader: 'varying float vY; void main() { vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK; uniform vec3 uW; varying float vY;
      void main() {
        gl_FragColor = vec4(uW, uK * (1.0 - smoothstep(-0.02, 0.52, vY)));
        #include <colorspace_fragment>
      }`,
  });

const TETES = 16;
const JATUH = TOKO.flatMap(([, x], i) => [0, 1, 2, 3].map((k) => [x - 0.6 + 0.4 * k + 0.07 * Math.sin(i * 3 + k * 5), -1.73, 0.98]));
const TETES_GEO = new THREE.SphereGeometry(0.009, 6, 5).scale(1, 2.2, 1);
const CINCIN_GEO = new THREE.RingGeometry(0.75, 1, 18).rotateX(-Math.PI / 2);

function Tetesan() {
  const air = useRef(null);
  const cincin = useRef(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#dfeaf0', roughness: 0.1, emissive: '#8fa8b8', emissiveIntensity: 0.35 }), []);
  const mc = useMemo(() => new THREE.MeshBasicMaterial({ color: '#eef4f6', transparent: true, opacity: 0.4, depthWrite: false }), []);
  useEffect(() => () => {
    mat.dispose();
    mc.dispose();
  }, [mat, mc]);
  useFrame(({ clock }) => {
    const diam = isMotionOff();
    air.current.visible = cincin.current.visible = !diam;
    if (diam) return;
    for (let i = 0; i < TETES; i++) {
      const [x, z, y] = JATUH[i];
      const lama = 1.7 + ((i * 0.618) % 1) * 2.6;
      const u = (clock.elapsedTime + i * 1.37) % lama;
      // Menggantung dulu, jatuh, lalu cincin kecil di genangan.
      const jatuh = u - 0.7;
      const h = y - Math.max(0, jatuh) ** 2 * 4.9;
      o.position.set(x, Math.max(0.05, h), z);
      o.scale.setScalar(h > 0.05 ? Math.min(1, u * 1.6) : 1e-4);
      o.updateMatrix();
      air.current.setMatrixAt(i, o.matrix);
      const s = jatuh - Math.sqrt((y - 0.05) / 4.9);
      o.position.y = 0.052;
      o.scale.setScalar(s > 0 && s < 0.6 ? 0.012 + 0.11 * s : 1e-4);
      o.updateMatrix();
      cincin.current.setMatrixAt(i, o.matrix);
    }
    air.current.instanceMatrix.needsUpdate = true;
    cincin.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={air} args={[TETES_GEO, mat, TETES]} frustumCulled={false} raycast={noRay} userData={SOFT} />
      <instancedMesh ref={cincin} args={[CINCIN_GEO, mc, TETES]} frustumCulled={false} raycast={noRay} userData={SOFT} />
    </>
  );
}

export default function UdaraBandung({ lite }) {
  const scene = useThree((s) => s.scene);
  const kubah = useRef(null);
  const kabut = useRef([]);
  const mat = useMemo(() => kubahBahan(), []);
  const map = useMemo(() => gambarKabut(), []);
  const letak = useMemo(() => (lite ? KABUT.slice(0, 5) : KABUT).map(([x, z, h, s, a]) => [x, bandungH(x, z) + h, z, s, a]), [lite]);
  useEffect(() => () => {
    mat.dispose();
    map?.dispose();
    SORE.v = 0;
  }, [mat, map]);
  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const jam = townHour();
    const p = worldToBandung(camera.position.x, camera.position.z);
    // Hanya untuk yang sedang di pulau ini, bukan kamera peta di atasnya.
    const di = camera.position.y < 9 && bandungInset(p.x, p.z) > -1.5 ? 1 : 0;
    const mau = di * hangatPada(jam);
    SORE.v += (mau - SORE.v) * (1 - Math.exp(-0.9 * dt));
    if (SORE.v < 0.002 && !mau) SORE.v = 0;
    const h = hujan();
    uBasah.value = Math.max(basahPada(jam), h);
    if (!isMotionOff()) uRiak.value = clock.elapsedTime * (0.5 + 5 * h);
    if (scene.fog) uKaki.value.copy(scene.fog.color);
    uAtas.value.copy(SIANG).lerp(MALAM, uNight.value);
    const k = kubah.current;
    k.visible = SORE.v > 0.01;
    mat.uniforms.uK.value = 0.5 * SORE.v * (1 - h);
    // Kubah ikut kamera; grup induknya bingkai pulau.
    k.position.set(p.x, camera.position.y, p.z);
    kabut.current.forEach((m, i) => {
      if (!m) return;
      const t = isMotionOff() ? 0 : clock.elapsedTime;
      const [x, y, z, , a] = letak[i];
      m.position.set(x + 0.7 * Math.sin(t * 0.05 + i * 1.9), y + 0.08 * Math.sin(t * 0.11 + i), z);
      // Menipis saat kamera menembusnya.
      const d = Math.hypot(m.position.x - p.x, m.position.y - camera.position.y, m.position.z - p.z);
      m.material.opacity = a * (1 - 0.55 * uNight.value) * Math.min(1, Math.max(0, (d - 0.8) / 2.2));
    });
  });
  return (
    <group userData={SOFT}>
      <mesh ref={kubah} material={mat} frustumCulled={false} raycast={noRay} renderOrder={-1} visible={false} userData={SOFT}>
        <sphereGeometry args={[66, 24, 16]} />
      </mesh>
      {map && letak.map((q, i) => (
        <sprite key={i} ref={(m) => (kabut.current[i] = m)} position={[q[0], q[1], q[2]]} scale={[q[3], q[3] * 0.32, 1]} raycast={noRay} userData={SOFT}>
          <spriteMaterial map={map} transparent opacity={0} depthWrite={false} color="#fff4e6" />
        </sprite>
      ))}
      <Tetesan />
    </group>
  );
}
