/**
 * Bagian Pulau Bandung yang bergerak: dua selendang yang menari sendiri di
 * panggung kecil, kelopak yang gugur (siang), kunang-kunang dan lentera yang
 * hanyut di sungai (malam), serta alas batu rel. Bingkai lokal pulau.
 * "Jeda animasi" / prefers-reduced-motion: selendang diam, yang lain tidak
 * bergerak.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { makeRng } from '../../kit/rng';
import { TARI, bandungInset, riverX, worldToBandung } from './bandung';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const noRay = () => null;

// ------------------------------------------------------------ selendang

const SEG = 72;
const RIBBON = (() => {
  const g = new THREE.BufferGeometry();
  const p = [];
  const ix = [];
  for (let i = 0; i <= SEG; i++) {
    p.push(i / SEG, -1, 0, i / SEG, 1, 0);
    if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.4);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1.7, 1));
  return g;
})();
// Jalur tangan penari: melingkar, naik, lalu jatuh pelan. Kain mengikuti jejaknya.
const RIBBON_VS = `
  uniform float uT, uSide, uLift;
  varying vec3 vN; varying vec3 vW; varying vec2 vU;
  #include <fog_pars_vertex>
  vec3 hand(float t) {
    float a = t * 1.15 + uSide * 1.5708;
    float r = 0.34 + 0.12 * sin(t * 0.83 + uSide);
    return vec3(cos(a) * r, 0.86 + uLift * 0.12 + (0.26 + 0.08 * uLift) * sin(t * 1.7 + uSide * 1.9) + 0.08 * sin(t * 3.1), sin(a) * r);
  }
  vec3 cloth(float u) {
    vec3 p = hand(uT - u * 2.3);
    p.y -= u * u * 0.34;                                   // ujung kain jatuh
    p.xz *= 1.0 + u * 0.35;
    p.y += 0.035 * sin(u * 15.0 - uT * 4.0) * u;
    p.y = max(p.y, 0.19 + 0.02 * sin(u * 20.0));
    return p;
  }
  void main() {
    float u = position.x;
    vec3 c = cloth(u);
    vec3 d = normalize(cloth(u + 0.012) - cloth(max(0.0, u - 0.012)) + vec3(1e-4));
    float roll = 0.5 * sin(u * 7.0 - uT * 2.2 + uSide * 2.0);
    vec3 up = normalize(vec3(0.0, 1.0, 0.0) - d * d.y);
    vec3 w = normalize(up * cos(roll) + cross(d, up) * sin(roll));
    float half_ = 0.062 * smoothstep(0.0, 0.06, u) * (1.0 + 0.25 * u);
    vec3 p = c + w * position.y * half_;
    vN = normalize(mat3(modelMatrix) * cross(d, w));
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vW = wp.xyz; vU = vec2(u, position.y);
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const RIBBON_FS = `
  uniform vec3 uColor, uTrim; uniform float uNight;
  varying vec3 vN; varying vec3 vW; varying vec2 vU;
  #include <fog_pars_fragment>
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
    if (dot(n, v) < 0.0) n = -n;
    // Pinggiran emas tipis, garis di dekat ujung, dan kawung kecil yang samar.
    float edge = max(smoothstep(0.82, 0.88, abs(vU.y)), smoothstep(0.965, 0.97, vU.x));
    edge = max(edge, step(0.9, vU.x) * smoothstep(0.3, 0.5, sin(vU.x * 420.0)));
    vec2 q = fract(vec2(vU.x * 26.0, vU.y * 1.5 + 0.5)) - 0.5;
    float petal = min(length(vec2((q.x + q.y) * 0.9, (q.x - q.y) * 2.2)), length(vec2((q.x - q.y) * 0.9, (q.x + q.y) * 2.2)));
    float motif = (1.0 - smoothstep(0.26, 0.36, petal)) * (1.0 - edge);
    vec3 c = mix(uColor, uTrim, max(edge * 0.9, motif * 0.34));
    float sun = 0.5 + 0.5 * dot(n, normalize(vec3(-0.75, 0.6, 0.27)));
    float back = pow(1.0 - abs(dot(n, v)), 2.0);
    vec3 day = c * (0.42 + 0.62 * sun) + c * back * 0.35;
    vec3 lamp = c * vec3(1.0, 0.8, 0.58) * (0.5 + 0.35 * sun + 0.3 * back);
    gl_FragColor = vec4(mix(day, lamp, uNight), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
export const RIBBON_GEO = RIBBON;
export const ribbonMat = (side, color) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uT: { value: 0 }, uSide: { value: side }, uLift: { value: 0 }, uNight: { value: 0 }, uColor: { value: new THREE.Color(color) }, uTrim: { value: new THREE.Color('#ffc94d') } },
    ]),
    vertexShader: RIBBON_VS,
    fragmentShader: RIBBON_FS,
  });

/** Dua selendang; beat.current = 1 saat kendang mulai: tariannya jadi lebih cepat dan tinggi. */
export function Selendang({ beat, night }) {
  const mats = useMemo(() => [ribbonMat(-1, '#c8202f'), ribbonMat(1, '#d9731c')], []);
  const st = useRef({ t: 3.2, lift: 0, left: 0 });
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  useFrame((_, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.05);
    if (beat.current > 0) {
      s.left = 5;
      beat.current = 0;
    }
    s.left = Math.max(0, s.left - dt);
    s.lift += ((s.left > 0 ? 1 : 0) - s.lift) * Math.min(1, dt * 2.2);
    if (!isMotionOff()) s.t += dt * (0.8 + 1.15 * s.lift);
    for (const m of mats) {
      m.uniforms.uT.value = s.t;
      m.uniforms.uLift.value = s.lift;
      m.uniforms.uNight.value = night;
    }
  });
  return (
    <group position={[TARI.x, 0, TARI.z]} userData={SOFT}>
      {mats.map((m, i) => (
        <mesh key={i} geometry={RIBBON} material={m} userData={SOFT} raycast={noRay} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------ kelopak & kunang-kunang

const FLOAT_VS = `
  attribute vec4 aRnd;
  uniform float uT, uScale, uFire;
  varying float vA; varying float vK; varying float vSpin;
  void main() {
    vec3 p = position;
    float t = uT * (0.6 + 0.5 * aRnd.x) + aRnd.y * 60.0;
    if (uFire > 0.5) {
      p += vec3(sin(t * 0.7 + aRnd.z * 6.3) * 0.5, sin(t * 0.9 + aRnd.w * 6.3) * 0.22, cos(t * 0.6 + aRnd.x * 6.3) * 0.5);
      vA = pow(0.5 + 0.5 * sin(t * 1.9), 3.0);
    } else {
      float f = fract(t * 0.045);
      p += vec3(f * -1.6 + 0.3 * sin(t * 0.9), -f * position.y, f * 0.7 + 0.25 * cos(t * 0.7));
      p.y = max(p.y, 0.03);
      vA = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.94, 1.0, f));
    }
    vK = aRnd.z; vSpin = t * 1.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min((uFire > 0.5 ? 0.075 : 0.05) * uScale / max(0.3, -mv.z), uScale * 0.03);
  }`;
const FLOAT_FS = `
  uniform float uFire, uAmount;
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
      gl_FragColor = vec4(mix(vec3(0.86, 0.3, 0.45), vec3(0.42, 0.18, 0.66), step(0.5, vK)), a);
    }
    #include <colorspace_fragment>
  }`;

function Melayang({ fire, count, amount }) {
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(fire ? 77 : 41);
    const pos = [];
    const r4 = [];
    while (pos.length < count * 3) {
      const x = (rnd() - 0.5) * 14;
      const z = fire ? -10 + rnd() * 11 : -9.5 + rnd() * 9;
      if (bandungInset(x, z) < 0.3) continue;
      if (fire && z > -3.7 && Math.abs(x) < 5.5) continue;
      pos.push(x, fire ? 0.25 + rnd() * 0.8 : 1.2 + rnd() * 1.6, z);
      r4.push(rnd(), rnd(), rnd(), rnd());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.Float32BufferAttribute(r4, 4));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uT: { value: 0 }, uScale: { value: 800 }, uFire: { value: fire ? 1 : 0 }, uAmount: { value: 0 } },
      vertexShader: FLOAT_VS,
      fragmentShader: FLOAT_FS,
    });
    return { geo: g, mat: m };
  }, [fire, count]);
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

// ------------------------------------------------------------ lentera sungai

const LENTERA_N = 9;
const LENTERA_GEO = new THREE.CylinderGeometry(0.05, 0.042, 0.085, 8, 1);
const LENTERA_MAT = new THREE.MeshBasicMaterial({ color: '#ffb765', toneMapped: false });
const RIVER = { z0: 0.75, z1: -8.35 };
function LenteraSungai() {
  const ref = useRef(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    for (let i = 0; i < LENTERA_N; i++) {
      const f = (i / LENTERA_N + t * 0.011) % 1;
      const z = RIVER.z0 + (RIVER.z1 - RIVER.z0) * f;
      const s = Math.min(1, f * 14, (1 - f) * 14);
      o.position.set(riverX(z) + 0.09 * Math.sin(i * 2.7 + t * 0.3), -0.055 + 0.006 * Math.sin(t * 1.4 + i), z);
      o.rotation.set(0.05 * Math.sin(t + i), t * 0.15 + i, 0);
      o.scale.setScalar(Math.max(0.001, s));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[LENTERA_GEO, LENTERA_MAT, LENTERA_N]} frustumCulled={false} userData={SOFT} raycast={noRay} />;
}

export function Hidup({ night, lite }) {
  return (
    <group userData={SOFT}>
      {night < 0.75 && <Melayang fire={false} count={lite ? 45 : 110} amount={0.95 * (1 - night)} />}
      {night > 0.25 && <Melayang fire count={lite ? 40 : 90} amount={night} />}
      {night > 0.35 && <LenteraSungai />}
    </group>
  );
}

// ------------------------------------------------------------ alas batu rel

/** Kerikil di bawah rel selama di daratan pulau; menutup alur sungai seperti gorong-gorong. */
export function Ballast({ rail }) {
  const ref = useRef(null);
  const geo = useMemo(() => {
    const pts = rail
      .map((p) => worldToBandung(p.x, p.z))
      .filter((p) => bandungInset(p.x, p.z) > 0.06 && p.z < -8);
    const rnd = makeRng(9);
    const pos = [];
    const col = [];
    const ix = [];
    const K = [[-0.82, -0.02], [-0.6, 0.012], [0, 0.014], [0.6, 0.012], [0.82, -0.02]];
    const c = new THREE.Color();
    const [c0, c1] = [new THREE.Color('#8a8172'), new THREE.Color('#6a6257')];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = -(b.z - a.z) / l;
      const nz = (b.x - a.x) / l;
      K.forEach(([k, y]) => {
        pos.push(p.x + nx * k, y, p.z + nz * k);
        c.copy(c0).lerp(c1, rnd());
        col.push(c.r, c.g, c.b);
      });
      if (i) for (let j = 0; j < 4; j++) ix.push((i - 1) * 5 + j, i * 5 + j, (i - 1) * 5 + j + 1, (i - 1) * 5 + j + 1, i * 5 + j, i * 5 + j + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, [rail]);
  useLayoutEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh ref={ref} geometry={geo} receiveShadow userData={{ walkIgnore: true, noCast: true }}>
      <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
}
