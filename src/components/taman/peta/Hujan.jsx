/**
 * Hujan di kota (jadwal: cuaca.js): garis hujan di sekitar kamera, riak kecil
 * di tanah, langit dan kabut kelabu, tanah menggelap dan mengilap.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { WATER_Y, islandGroundY, islandWalkLimit } from './PetaIsland';
import { BASAH, SORE, hujan } from './cuaca';
import { PAVILION, bandungToWorld } from './linimasa/bandung';
import { linimasaActive, linimasaStand } from './linimasa/layout';
import { AULA, HALTE_KOTA } from './linimasa/tunasTata';

const TETAP = { walkIgnore: true, noBatch: true, noCast: true, noShadow: true };
const noRay = () => null;
const KELABU = [new THREE.Color('#2b3244'), new THREE.Color('#a9b2ba')];
const HANGAT = new THREE.Color('#f0d3a8');
const _c = new THREE.Color();
const _o = new THREE.Object3D();
const P = bandungToWorld(PAVILION.x, PAVILION.z);
/** Tempat beratap: [x, z, jari-jari]. */
const TEDUH = [[P.x, P.z, 1.75], [HALTE_KOTA.x, HALTE_KOTA.z, 0.5], [AULA.x, AULA.z, 0.8]];

function garis(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => Math.random())), 4));
  g.instanceCount = n;
  return g;
}
const bahanGaris = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uH: { value: 0 }, uTeduh: { value: 0 }, uWarna: { value: new THREE.Color() } },
    // Kotak 13×8×13 yang ikut kamera; tiap garis membungkus di dalamnya.
    vertexShader: `
      attribute vec4 aB; uniform float uT, uH, uTeduh; varying float vA;
      void main() {
        vec3 K = vec3(13.0, 8.0, 13.0);
        vec3 b = aB.xyz * K + vec3(-0.35, -7.5 - 2.5 * aB.w, 0.1) * uT;
        vec3 c = mod(b - cameraPosition, K) - K * 0.5;
        float d = length(c.xz);
        vec2 s = d > 0.001 ? vec2(-c.z, c.x) / d : vec2(1.0, 0.0);
        vec3 p = cameraPosition + c;
        p.y += position.y * (0.24 + 0.2 * aB.w);
        p.x += position.y * 0.012;
        p.xz += s * position.x * (0.0016 + 0.0009 * d) * (0.35 + 0.65 * position.y);
        vA = uH * smoothstep(0.35 + 2.6 * uTeduh, 1.1 + 2.8 * uTeduh, d) * (1.0 - smoothstep(4.8, 6.5, d)) * step(aB.w, 0.25 + uH * 0.75) * (0.35 + 0.65 * position.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uWarna; varying float vA; void main() { gl_FragColor = vec4(uWarna, vA * 0.5); }`,
  });

const RIAK = new THREE.RingGeometry(0.72, 1, 14).rotateX(-Math.PI / 2);

export default function Hujan({ isMobile, golden = 1, bus }) {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const h = useRef(0);
  const geo = useMemo(() => garis(isMobile ? 1100 : 1700), [isMobile]);
  const mat = useMemo(() => bahanGaris(), []);
  const mesh = useRef(null);
  const kubah = useRef(null);
  const riak = useRef(null);
  const n = isMobile ? 26 : 56;
  const titik = useMemo(() => Array.from({ length: n }, (_, i) => ({ t: -(i / n) * 0.7, x: 0, y: -99, z: 0 })), [n]);
  const asal = useRef({ expo: gl.toneMappingExposure, fog: null, warna: new THREE.Color(), bahan: new Map() });

  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  // Ditinggal saat hujan: semua kembali kering.
  useEffect(() => {
    const A = asal.current;
    return () => {
      if (h.current <= 0 && !A.sore) return;
      gl.toneMappingExposure = A.expo;
      if (A.fog) A.fog.color.copy(A.warna);
      A.bahan.forEach((b, m) => {
        m.roughness = b.r;
        m.color.copy(b.c);
      });
    };
  }, [gl]);

  useFrame(({ camera, clock }, dt) => {
    const mau = hujan();
    const A = asal.current;
    if (h.current <= 0 && mau <= 0 && SORE.v < 0.004) {
      if (A.sore) {
        A.sore = false;
        if (A.fog) A.fog.color.copy(A.warna);
        A.fog = null;
      }
      A.expo = gl.toneMappingExposure;
      if (mesh.current.visible) mesh.current.visible = kubah.current.visible = riak.current.visible = false;
      return;
    }
    const v = (h.current = mau > h.current ? Math.min(mau, h.current + dt * 0.25) : Math.max(mau, h.current - dt * 0.25));
    A.sore = SORE.v >= 0.004;
    const tenang = isMotionOff();
    const W = bus?.jalan;
    // Di dalam gerbong jendelanya tertutup; di bawah atap hujan hanya di luar.
    const dalam = Boolean(W?.ride);
    const teduh = Boolean(W) && linimasaActive() && TEDUH.some(([x, z, q]) => Math.hypot(camera.position.x - x, camera.position.z - z) < q);
    mesh.current.visible = v > 0.01 && !tenang;
    riak.current.visible = v > 0.05 && !tenang && Boolean(W);
    kubah.current.visible = v > 0.01;
    const U = mat.uniforms;
    U.uT.value = clock.elapsedTime % 1000;
    U.uH.value = v;
    U.uTeduh.value = dalam || teduh ? 1 : 0;
    _c.copy(KELABU[0]).lerp(KELABU[1], golden);
    U.uWarna.value.copy(_c).lerp(WHITE, 0.2 + 0.3 * golden);

    // Tanpa hujan pencahayaannya tidak disentuh: jamnya bisa berganti selagi di Bandung.
    if (v > 0) gl.toneMappingExposure = A.expo * (1 - 0.16 * v);
    else A.expo = gl.toneMappingExposure;
    const f = scene.fog;
    if (f) {
      // React memasang kabut baru saat jamnya berubah: warna asalnya dibaca ulang.
      if (A.fog !== f) {
        A.fog = f;
        A.warna.copy(f.color);
      }
      f.color.copy(A.warna).lerp(HANGAT, 0.55 * SORE.v * (1 - v)).lerp(_c, 0.7 * v);
    }
    kubah.current.position.copy(camera.position);
    kubah.current.material.color.copy(_c);
    kubah.current.material.opacity = 0.78 * v;
    BASAH.forEach((m) => {
      let b = A.bahan.get(m);
      if (!b) A.bahan.set(m, (b = { r: m.roughness, c: m.color.clone() }));
      m.roughness = b.r * (1 - 0.6 * v);
      m.color.copy(b.c).multiplyScalar(1 - 0.24 * v);
    });
    if (v <= 0) return;

    if (riak.current.visible) {
      for (let i = 0; i < n; i++) {
        const r = titik[i];
        r.t += dt;
        if (r.t > 0.5) {
          r.t = -Math.random() * 0.2;
          const a = Math.random() * Math.PI * 2;
          const d = 0.6 + Math.random() * 4.6;
          r.x = camera.position.x + Math.cos(a) * d;
          r.z = camera.position.z + Math.sin(a) * d;
          const darat = Math.hypot(r.x, r.z) < islandWalkLimit(r.x, r.z, 0) || linimasaStand(r.x, r.z);
          r.y = (darat ? islandGroundY(r.x, r.z) : WATER_Y) + 0.03;
          if (dalam || (teduh && d < 1.8)) r.y = -99;
        }
        const u = Math.max(0, r.t / 0.5);
        _o.position.set(r.x, r.y, r.z);
        _o.scale.setScalar(u > 0 ? (0.012 + 0.042 * u) * v * (u > 0.8 ? (1 - u) * 5 : 1) : 1e-5);
        _o.updateMatrix();
        riak.current.setMatrixAt(i, _o.matrix);
      }
      riak.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group userData={TETAP}>
      <mesh ref={mesh} geometry={geo} material={mat} frustumCulled={false} raycast={noRay} visible={false} renderOrder={6} />
      <mesh ref={kubah} frustumCulled={false} raycast={noRay} visible={false} renderOrder={-1}>
        <sphereGeometry args={[70, 24, 14]} />
        <meshBasicMaterial side={THREE.BackSide} transparent depthWrite={false} fog={false} />
      </mesh>
      <instancedMesh ref={riak} args={[RIAK, undefined, n]} frustumCulled={false} raycast={noRay} visible={false}>
        <meshBasicMaterial color="#e4edf2" transparent opacity={0.34} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
const WHITE = new THREE.Color('#ffffff');
