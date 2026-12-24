/**
 * Kembang api tahun baru di atas laut Terminal Senja. Jadwal dan bentuk
 * letusan dari tahunBaru.js; di luar acara komponen ini tidak menggambar
 * apa pun. Semua letusan = satu Points, dihitung di vertex shader; angka
 * langit satu lagi; masing-masing punya pantulan di permukaan laut.
 * "Jeda animasi" / prefers-reduced-motion: tidak ditampilkan.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeRng } from '../../kit/rng';
import { WATER_Y } from '../PetaIsland';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { fontsReady } from './papanTeks';
import { SUN, TERRACE } from './layout';
import { SHELL_LIFE, SHELL_RISE, angkaLangit, eventNow, letusanAktif, setClockOffset, tahunBaru } from './tahunBaru';

// Bingkai langit: tengahnya di atas laut arah matahari terbenam, sumbu kanan
// dilihat dari teras.
const FAR = 24;
const CENTER = new THREE.Vector3(TERRACE.x + SUN.x * FAR, 0, TERRACE.z + SUN.z * FAR);
const RIGHT = new THREE.Vector3(-SUN.z, 0, SUN.x);
const TRAIL = 7; // titik per percikan: kepala + ekor
const FIGURE_N = 1600;
const FIGURE_W = 24;

// Ukuran layar + pantulan. Laut berombak merentang pantulan ke arah
// cakrawala (seperti jalur bulan), jadi titiknya ditaruh di permukaan air
// searah letusannya, pada sudut turun yang lebih landai dari cermin rata.
// Letaknya di air sungguhan, jadi pulau dan peron tetap menutupinya.
const PROJECT = `
  uniform float uScale;
  uniform float uMirror;
  uniform float uTime;
  varying vec3 vColor;
  varying float vAlpha;
  void place(vec3 p, float size) {
    float dist = distance(cameraPosition, p);
    if (uMirror > 0.5) {
      vec2 away = p.xz - cameraPosition.xz;
      float flat_ = max(1.0, length(away));
      float h = cameraPosition.y - ${(WATER_Y + 0.1).toFixed(2)};
      float slope = max(0.02, (p.y - cameraPosition.y) / flat_) * (0.2 + 0.07 * sin(p.y * 9.0 + p.x * 5.0 + uTime * 1.7));
      float reach = h / slope;
      vAlpha *= (1.0 - smoothstep(1.1, 2.6, reach / flat_)) * (0.45 + 0.55 * sin(p.x * 9.0 + p.y * 13.0 + uTime * 3.0));
      vec2 side = vec2(-away.y, away.x) / flat_;
      p.xz = cameraPosition.xz + away / flat_ * reach + side * 0.012 * reach * sin(p.y * 7.0 + uTime * 2.1);
      p.y = ${(WATER_Y + 0.1).toFixed(2)};
      size *= 1.5;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = max(1.6, size * uScale / max(0.5, dist));
  }`;

const SHELL_VS = (k) => `
  attribute vec3 aDir;
  attribute vec4 aRnd; // kecepatan, ekor 0..1, acak, sudut
  attribute float aShell;
  uniform vec4 uPos[${k}];   // puncak xyz, jari-jari
  uniform vec4 uInfo[${k}];  // umur, jenis, acak, -
  uniform vec3 uA[${k}];
  uniform vec3 uB[${k}];
  uniform vec3 uRight;
  ${PROJECT}
  void main() {
    int i = int(aShell + 0.5);
    vec4 P = uPos[i];
    vec4 I = uInfo[i];
    float age = I.x;
    vColor = uA[i];
    vAlpha = 0.0;
    vec3 p = P.xyz;
    float size = 0.2;
    if (age >= 0.0 && age < ${SHELL_RISE.toFixed(2)}) {
      // Naik: seutas percikan emas yang melambat menjelang puncak.
      float lag = aRnd.z * 0.34;
      float t = clamp((age - lag) / ${SHELL_RISE.toFixed(2)}, 0.0, 1.0);
      p.y = mix(${WATER_Y.toFixed(2)}, P.y, 1.0 - (1.0 - t) * (1.0 - t));
      p += aDir * 0.09 * aRnd.z;
      vColor = vec3(1.0, 0.78, 0.45);
      vAlpha = step(aRnd.w, 0.16) * (1.0 - aRnd.z) * 0.9 * step(lag, age);
      size = 0.16;
    } else if (age >= 0.0) {
      float tau = age - ${SHELL_RISE.toFixed(2)};
      float life = ${(SHELL_LIFE - SHELL_RISE).toFixed(2)};
      bool ring = I.y > 0.5 && I.y < 1.5;
      bool willow = I.y > 1.5 && I.y < 2.5;
      bool bloom = I.y > 2.5;
      float back = aRnd.y * (willow ? 0.75 : 0.3);
      float t = max(0.0, tau - back);
      float ang = aRnd.w * 6.28318;
      vec3 dir = aDir;
      float speed = 0.8 + 0.2 * aRnd.x;
      if (ring) {
        float tilt = 0.5 + 0.45 * I.z;
        dir = uRight * cos(ang) + vec3(0.0, 1.0, 0.0) * sin(ang) * tilt + cross(uRight, vec3(0.0, 1.0, 0.0)) * sin(ang) * (1.0 - tilt);
        speed = 1.0;
      } else if (bloom) {
        // Bunga aprikot: lima kelopak membulat menghadap teras.
        float petal = pow(abs(cos(2.5 * ang)), 0.55);
        float edge = 0.28 + 0.72 * petal;
        float r = aRnd.x < 0.55 ? edge : edge * sqrt(fract(aRnd.x * 7.31));
        dir = uRight * sin(ang + I.z) + vec3(0.0, 1.0, 0.0) * cos(ang + I.z);
        speed = r;
        vColor = mix(uB[i], uA[i], smoothstep(0.12, 0.45, r));
      } else {
        vColor = mix(uA[i], uB[i], aRnd.x * aRnd.x);
      }
      p += dir * P.w * speed * (1.0 - exp(-2.6 * t)) * (willow ? 0.85 : 1.0);
      p.y -= (willow ? 0.6 : 0.24) * t * t;
      float fade = 1.0 - smoothstep(willow ? 0.55 : 0.4, 1.0, tau / life);
      float twinkle = mix(1.0, 0.55 + 0.45 * sin(uTime * 17.0 + aRnd.z * 60.0), smoothstep(0.35, 0.7, tau / life));
      vAlpha = fade * twinkle * (1.0 - 0.86 * aRnd.y);
      size = mix(0.21, 0.08, aRnd.y);
      // Kilat lembut saat pecah.
      vColor = mix(vColor, vec3(1.0, 0.95, 0.88), 0.55 * exp(-6.0 * tau));
    }
    if (vAlpha < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    place(p, size);
  }`;

const FIGURE_VS = `
  attribute vec3 aRnd;
  uniform vec3 uCenter;
  uniform vec3 uRight;
  uniform float uAge;
  uniform float uLife;
  ${PROJECT}
  void main() {
    float open = 1.0 - exp(-(uLife < 2.0 ? 14.0 : 3.2) * uAge);
    float end = smoothstep(0.62, 1.0, uAge / uLife);
    vec3 q = position * mix(0.05, 1.0, open);
    vec3 p = uCenter + uRight * (q.x + (aRnd.x - 0.5) * (0.06 + 0.9 * end)) + vec3(0.0, q.y + (aRnd.y - 0.5) * 0.06, 0.0);
    p.y -= end * end * (0.8 + 2.4 * aRnd.z);
    vColor = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.62, 0.76), smoothstep(-2.0, 2.0, position.y));
    vAlpha = (1.0 - end) * (0.72 + 0.28 * sin(uTime * 9.0 + aRnd.z * 50.0));
    place(p, 0.17);
  }`;

const FS = `
  uniform float uMirror;
  uniform float uGain;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (uMirror > 0.5) c.y *= 0.55;
    float r = length(c) * 2.0;
    float a = (1.0 - smoothstep(0.1, 1.0, r)) * max(0.0, vAlpha);
    if (a < 0.004) discard;
    float core = 1.0 - smoothstep(0.0, 0.45, r);
    gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.28 * core) * uGain, a * (uMirror > 0.5 ? 0.17 : 1.0));
    #include <colorspace_fragment>
  }`;

const UD = { walkIgnore: true, noCast: true, noBatch: true };
const never = () => null;

function material(vertexShader, uniforms, mirror) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: FS,
    uniforms: { ...uniforms, uMirror: { value: mirror ? 1 : 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

function buildShells(max, sparks) {
  const n = max * sparks * TRAIL;
  const dir = new Float32Array(n * 3);
  const rnd = new Float32Array(n * 4);
  const shell = new Float32Array(n);
  const rng = makeRng(2027);
  let v = 0;
  for (let s = 0; s < max; s++) {
    for (let i = 0; i < sparks; i++) {
      const y = 1 - (2 * (i + 0.5)) / sparks;
      const a = i * 2.39996 + s;
      const q = Math.sqrt(1 - y * y);
      const [r0, r1, r2] = [rng(), rng(), rng()];
      for (let k = 0; k < TRAIL; k++, v++) {
        dir.set([Math.cos(a) * q, y, Math.sin(a) * q], v * 3);
        rnd.set([r0, k / (TRAIL - 1), r1, r2], v * 4);
        shell[v] = s;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  g.setAttribute('aShell', new THREE.BufferAttribute(shell, 1));
  return g;
}

/** Isi geometri dengan titik-titik di dalam huruf `text`. */
function fillFigure(geo, text) {
  const W = 512;
  const H = 200;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '700 170px "Fraunces Variable", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, W / 2, H / 2 + 6);
  const px = g.getImageData(0, 0, W, H).data;
  const inside = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 128) inside.push([x, y]);
  const pos = geo.attributes.position;
  const n = Math.min(FIGURE_N, Math.floor(inside.length / 2));
  for (let i = 0; i < n; i++) {
    const [x, y] = inside[Math.floor(((i + 0.5) * inside.length) / n)];
    pos.setXYZ(i, ((x - W / 2) / W) * FIGURE_W, ((H / 2 - y) / W) * FIGURE_W, 0);
  }
  pos.needsUpdate = true;
  geo.setDrawRange(0, n);
}

/** Acara bawaan: tahun baru di atas laut Terminal Senja. */
const TAHUN_BARU = {
  pusat: CENTER, kanan: RIGHT, dalam: SUN, cermin: true,
  baca: (max, lite) => {
    const now = eventNow();
    return { now, list: letusanAktif(now, { max, lite }), fig: angkaLangit(now) };
  },
};

/** `acara`: letak langitnya dan letusan yang sedang menyala (dipakai juga LenteraKota.jsx). */
export function Pertunjukan({ lite, acara = TAHUN_BARU }) {
  const max = lite ? 5 : 8;
  const S = useMemo(() => {
    const arr = (make) => Array.from({ length: max }, make);
    const shared = { uScale: { value: 400 }, uTime: { value: 0 }, uGain: { value: lite ? 1.2 : 2.3 }, uRight: { value: acara.kanan } };
    const su = {
      ...shared,
      uPos: { value: arr(() => new THREE.Vector4()) },
      uInfo: { value: arr(() => new THREE.Vector4(-1, 0, 0, 0)) },
      uA: { value: arr(() => new THREE.Color()) },
      uB: { value: arr(() => new THREE.Color()) },
    };
    const fu = { ...shared, uCenter: { value: acara.pusat.clone().setY(13.2) }, uAge: { value: 0 }, uLife: { value: 9 } };
    const figGeo = new THREE.BufferGeometry();
    const rnd = new Float32Array(FIGURE_N * 3);
    const rng = makeRng(31);
    for (let i = 0; i < rnd.length; i++) rnd[i] = rng();
    figGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FIGURE_N * 3), 3));
    figGeo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
    return {
      su,
      fu,
      geo: buildShells(max, lite ? 110 : 260),
      figGeo,
      mats: [false, true].map((m) => material(SHELL_VS(max), su, m)),
      figMats: [false, true].map((m) => material(FIGURE_VS, fu, m)),
    };
  }, [max, lite, acara]);
  useEffect(
    () => () => {
      S.geo.dispose();
      S.figGeo.dispose();
      [...S.mats, ...S.figMats].forEach((m) => m.dispose());
    },
    [S],
  );
  const shells = useRef();
  const figure = useRef();
  const st = useRef({ text: '', boomed: new Map(), font: false });
  useEffect(() => {
    let live = true;
    fontsReady.then(() => {
      if (live) Object.assign(st.current, { font: true, text: '' });
    });
    return () => {
      live = false;
    };
  }, []);
  useFrame(({ camera, size, gl, clock }) => {
    const still = isMotionOff() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const A = acara.baca(max, lite);
    const { now } = A;
    const list = still ? [] : A.list;
    const fig = still ? null : A.fig;
    const s = st.current;
    S.su.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5];
    S.su.uTime.value = clock.elapsedTime % 600;
    if (shells.current) shells.current.visible = list.length > 0;
    if (figure.current) figure.current.visible = !!fig && s.font;
    for (let i = 0; i < max; i++) {
      const L = list[i];
      const info = S.su.uInfo.value[i];
      if (!L) {
        info.x = -1;
        continue;
      }
      const P = S.su.uPos.value[i];
      const x = acara.pusat.x + acara.kanan.x * L.side + acara.dalam.x * L.deep;
      const z = acara.pusat.z + acara.kanan.z * L.side + acara.dalam.z * L.deep;
      P.set(x, L.up, z, L.size);
      const age = (now - L.t0) / 1000;
      info.set(age, L.kind, (L.id % 97) / 97, 0);
      S.su.uA.value[i].set(L.a);
      S.su.uB.value[i].set(L.b);
      // Dentumnya menyusul cahayanya, makin jauh makin lambat dan pelan.
      if (!s.boomed.has(L.id)) {
        const { level, pan } = trainSfxSpace(camera, P, 85);
        const late = SHELL_RISE + camera.position.distanceTo(P) / 90;
        if (age > late) {
          s.boomed.set(L.id, now);
          if (age < late + 0.4) playTrainSfx('boom', level, pan);
        }
      }
    }
    if (s.boomed.size > 60) for (const [id, t] of s.boomed) if (now - t > 20e3) s.boomed.delete(id);
    if (fig && s.font) {
      if (fig.text !== s.text) {
        s.text = fig.text;
        fillFigure(S.figGeo, fig.text);
      }
      S.fu.uAge.value = fig.age;
      S.fu.uLife.value = fig.life;
    }
  });
  return (
    <group userData={UD}>
      <group ref={shells} visible={false} userData={UD}>
        {S.mats.slice(0, acara.cermin ? 2 : 1).map((m, i) => (
          <points key={i} geometry={S.geo} material={m} frustumCulled={false} renderOrder={3} userData={UD} raycast={never} />
        ))}
      </group>
      <group ref={figure} visible={false} userData={UD}>
        {S.figMats.map((m, i) => (
          <points key={i} geometry={S.figGeo} material={m} frustumCulled={false} renderOrder={3} userData={UD} raycast={never} />
        ))}
      </group>
    </group>
  );
}

/** Dipasang selalu; baru hidup saat acaranya (dicek tiap 20 detik). */
export default function KembangApi({ lite = false }) {
  const [on, setOn] = useState(() => tahunBaru(eventNow()).mode !== null);
  useEffect(() => {
    const id = setInterval(() => setOn(tahunBaru(eventNow()).mode !== null), 20e3);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!on) return undefined;
    let live = true;
    // Hitung mundur memakai jam server, bukan jam perangkat yang bisa meleset.
    import('../../../../lib/firebase')
      .then((m) => (m.isFirebaseConfigured ? m.serverNow() : null))
      .then((t) => {
        if (live && t !== null) setClockOffset(t - Date.now());
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [on]);
  return on ? <Pertunjukan lite={lite} /> : null;
}
