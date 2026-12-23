/**
 * Taman di empat pulau bab (letak di letakTaman.js): pohon dan bunga, kelopak
 * (siang), kunang-kunang (malam), lightstick Pulau Sorot, dan selendang kedua
 * di Pulau Mimpi. Meminjam model pulau-bandung-alam (tekstur kecil).
 *
 * Bunga dan yang bergerak hanya digambar saat kamera dekat. "Jeda animasi" /
 * prefers-reduced-motion: semuanya diam.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { BakedPropsProvider, useBakedProps } from '../../kit/BakedProps';
import { makeRng } from '../../kit/rng';
import { nightOf, useTownHour } from '../dayClock';
import { TARI } from './bandung';
import { Selendang } from './bandungHidup';
import { getIslandLoad, subscribeIslandLoad } from './islandLoad';
import { ISLANDS, linimasaSdf } from './layout';
import { TARI_MIMPI, TEMA, lightstickSorot, tamanPulau } from './letakTaman';
import WargaPulau from './WargaPulau';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const noRay = () => null;
const POHON = new Set(['PinusA', 'PinusB', 'PohonUngu', 'PohonMerah']);
const JAUH = new Set([...POHON, 'Semak', 'BatuA']);

function Tanaman({ geometry, material, list, solid }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    list.forEach(([x, y, z, r, s], i) => {
      d.position.set(x, y, z);
      d.rotation.y = r;
      d.scale.setScalar(s);
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
    ref.current.computeBoundingBox();
  }, [list, geometry]);
  return <instancedMesh ref={ref} geometry={geometry} material={material} args={[undefined, undefined, list.length]} receiveShadow userData={solid ? undefined : SOFT} />;
}

function Taman({ id, lite, close }) {
  const baked = useBakedProps();
  const list = useMemo(() => tamanPulau(id, lite), [id, lite]);
  if (!baked) return null;
  baked.material.side = THREE.DoubleSide;
  return Object.entries(list).map(([n, l]) =>
    baked.geo[n] && !(id === 'tunas' && n !== 'BatuA') && (close || JAUH.has(n)) ? <Tanaman key={n} geometry={baked.geo[n]} material={baked.material} list={l} solid={POHON.has(n)} /> : null,
  );
}

// ------------------------------------------------------------ kelopak & kunang-kunang

const VS = `
  attribute vec4 aRnd;
  uniform float uT, uScale, uFire;
  varying float vA; varying float vK; varying float vSpin;
  void main() {
    vec3 p = position;
    float t = uT * (0.6 + 0.5 * aRnd.x) + aRnd.y * 60.0;
    if (uFire > 0.5) {
      p += vec3(sin(t * 0.7 + aRnd.z * 6.3) * 0.5, sin(t * 0.9 + aRnd.w * 6.3) * 0.2, cos(t * 0.6 + aRnd.x * 6.3) * 0.5);
      vA = pow(0.5 + 0.5 * sin(t * 1.9), 3.0);
    } else {
      float f = fract(t * 0.045);
      p += vec3(f * -1.4 + 0.3 * sin(t * 0.9), -f * position.y, f * 0.6 + 0.25 * cos(t * 0.7));
      vA = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.94, 1.0, f));
    }
    vK = aRnd.z; vSpin = t * 1.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min((uFire > 0.5 ? 0.075 : 0.045) * uScale / max(0.3, -mv.z), uScale * 0.03);
  }`;
const FS = `
  uniform float uFire, uAmount; uniform vec3 uA, uB;
  varying float vA; varying float vK; varying float vSpin;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    if (uFire > 0.5) {
      float r = length(q);
      float a = (smoothstep(1.0, 0.0, r) * 0.35 + smoothstep(0.35, 0.1, r)) * vA * uAmount;
      gl_FragColor = vec4(vec3(1.0, 0.88, 0.42) * a, a);
    } else {
      float c = cos(vSpin), s = sin(vSpin);
      q = mat2(c, -s, s, c) * q;
      q.y *= 1.5 + 0.9 * sin(vSpin * 1.7);
      float a = smoothstep(0.95, 0.8, length(q)) * vA * uAmount;
      if (a < 0.02) discard;
      gl_FragColor = vec4(mix(uA, uB, step(0.5, vK)), a);
    }
    #include <colorspace_fragment>
  }`;

function Melayang({ I, fire, count, amount }) {
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(I.seed * 13 + (fire ? 7 : 1));
    const pos = [];
    const r4 = [];
    while (pos.length < count * 3) {
      const x = I.x + (rnd() - 0.5) * I.r * 2;
      const z = I.z + (rnd() - 0.5) * I.r * 2;
      if (linimasaSdf(x, z) > -0.4) continue;
      pos.push(x, fire ? 0.25 + rnd() * 0.8 : 1.2 + rnd() * 1.5, z);
      r4.push(rnd(), rnd(), rnd(), rnd());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.Float32BufferAttribute(r4, 4));
    const [a, b] = TEMA[I.id].kelopak;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uT: { value: 0 },
        uScale: { value: 800 },
        uFire: { value: fire ? 1 : 0 },
        uAmount: { value: 0 },
        uA: { value: new THREE.Color(a) },
        uB: { value: new THREE.Color(b) },
      },
      vertexShader: VS,
      fragmentShader: FS,
    });
    return { geo: g, mat: m };
  }, [I, fire, count]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(({ clock, camera, gl }) => {
    if (!isMotionOff()) mat.uniforms.uT.value = clock.elapsedTime;
    mat.uniforms.uAmount.value = amount;
    mat.uniforms.uScale.value = gl.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  });
  return <points geometry={geo} material={mat} frustumCulled={false} userData={SOFT} raycast={noRay} />;
}

// ------------------------------------------------------------ lightstick

const STICK = new THREE.CapsuleGeometry(0.014, 0.11, 3, 8).translate(0, 0.17, 0);
const GRIP = new THREE.CylinderGeometry(0.01, 0.012, 0.11, 7).translate(0, 0.05, 0);
const GRIP_MAT = new THREE.MeshStandardMaterial({ color: '#f1ece6', roughness: 0.6 });
const WARNA = ['#ff5d8f', '#ff9ec0', '#fff0d8'];

function Lightstick({ lite, night }) {
  const list = useMemo(() => lightstickSorot(lite), [lite]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useEffect(() => {
    mat.color.setScalar(0.82 + 0.5 * night);
  }, [mat, night]);
  const stick = useRef(null);
  const grip = useRef(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const last = useRef(null);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    list.forEach((l, i) => stick.current.setColorAt(i, c.set(WARNA[Math.floor(l[5] * WARNA.length)])));
    stick.current.instanceColor.needsUpdate = true;
    last.current = null;
  }, [list]);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    if (t === last.current) return;
    last.current = t;
    list.forEach(([x, y, z, r, f], i) => {
      // Serempak seperti penonton, dengan sedikit selisih tiap orang.
      o.position.set(x, y + 0.03 + 0.012 * Math.sin(t * 2.4 + f * 0.3), z);
      o.rotation.set(0, r, 0.3 * Math.sin(t * 1.2 + f * 0.12));
      o.updateMatrix();
      stick.current.setMatrixAt(i, o.matrix);
      grip.current.setMatrixAt(i, o.matrix);
    });
    stick.current.instanceMatrix.needsUpdate = true;
    grip.current.instanceMatrix.needsUpdate = true;
  });
  const p = { frustumCulled: false, userData: SOFT, raycast: noRay };
  return (
    <>
      <instancedMesh ref={stick} args={[STICK, mat, list.length]} {...p} />
      <instancedMesh ref={grip} args={[GRIP, GRIP_MAT, list.length]} {...p} />
    </>
  );
}

// ------------------------------------------------------------ selendang Mimpi

function SelendangMimpi({ night }) {
  const beat = useRef(-1);
  return (
    <group position={[TARI_MIMPI.x - TARI.x, -0.13, TARI_MIMPI.z - TARI.z]} userData={SOFT}>
      <Selendang beat={beat} night={night} />
    </group>
  );
}

// ------------------------------------------------------------ pulau

function Pulau({ I, lite, night }) {
  const [close, setClose] = useState(false);
  const st = useRef({ t: 0, on: false });
  useFrame(({ camera }, dt) => {
    const s = st.current;
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.5;
    const on = Math.hypot(camera.position.x - I.x, camera.position.z - I.z) < I.r + (s.on ? 10 : 7);
    if (on !== s.on) {
      s.on = on;
      setClose(on);
    }
  });
  return (
    <>
      <Taman id={I.id} lite={lite} close={close} />
      {close && night < 0.75 && <Melayang I={I} count={lite ? 24 : 60} amount={0.95 * (1 - night)} />}
      {close && night > 0.25 && <Melayang I={I} fire count={lite ? 24 : 55} amount={night} />}
      {close && I.id === 'sorot' && <Lightstick lite={lite} night={night} />}
      {close && <WargaPulau id={I.id} lite={lite} />}
      {close && I.id === 'mimpi' && TARI_MIMPI && <SelendangMimpi night={night} />}
    </>
  );
}

export default function TamanPulau({ lite = false }) {
  const load = useSyncExternalStore(subscribeIslandLoad, getIslandLoad);
  const night = nightOf(useTownHour());
  return (
    <group name="pulau-hidup" userData={{ noBatch: true }}>
      <BakedPropsProvider name="pulau-bandung-alam" tex="pulau-bandung-alam-m" normal={false} enabled={load.size > 0}>
        {ISLANDS.filter((I) => load.has(I.id)).map((I) => (
          <Pulau key={I.id} I={I} lite={lite} night={night} />
        ))}
      </BakedPropsProvider>
    </group>
  );
}
