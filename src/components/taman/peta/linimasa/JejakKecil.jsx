/**
 * Yang tampak dari jejak.js di Pulau Bandung: telapak kaki yang menyala
 * bergantian, cahaya di perhentian berikutnya, dan tari rampak di akhir.
 * Juga uap: kaki air terjun, dan gerobak batagor.
 *
 * "Jeda animasi" / prefers-reduced-motion: jejak menyala rata, uap diam.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { makeRng } from '../../kit/rng';
import { nightOf, useTownHour } from '../dayClock';
import { BANDUNG, FALL_X, GEROBAK, TARI, bandungReady, worldToBandung } from './bandung';
import { Selendang } from './bandungHidup';
import { uNight } from './cahayaBandung';
import { gadisBerangkat, getKisah } from './kisahBandung';
import { kabari } from '../walk/jelajah';
import { singgahDi } from './singgah';
import { baruLanjut } from './ceritaPulau';
import { jemputKereta, tahanKereta } from './jadwalKereta';
import { LAMA_RAMPAK, LAMA_TEKS, LANGKAH, PENUTUP, SAMBUNG, TELAPAK, getJejak, sampai, setJejak, subscribeJejak } from './jejak';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const noRay = () => null;

// ------------------------------------------------------------ telapak

const KAKI = (() => {
  // Sol sepatu kecil: bagian depan dan tumit, rebah di tanah, ujung ke +z.
  const depan = new THREE.Shape().absellipse(0, 0.026, 0.024, 0.036, 0, Math.PI * 2);
  const tumit = new THREE.Shape().absellipse(0, -0.036, 0.018, 0.019, 0, Math.PI * 2);
  return new THREE.ShapeGeometry([depan, tumit], 9).rotateX(Math.PI / 2).scale(1.3, 1, 1.3);
})();

export function Telapak({ at, daftar = TELAPAK }) {
  const ref = useRef(null);
  const geo = useMemo(() => {
    const g = KAKI.clone();
    const urut = {};
    g.setAttribute('aSeg', new THREE.InstancedBufferAttribute(new Float32Array(daftar.flatMap((t) => [t[4], (urut[t[4]] = (urut[t[4]] ?? -1) + 1)])), 2));
    return g;
  }, [daftar]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uNext: { value: 1 }, uCalm: { value: 0 } },
        vertexShader: `
          attribute vec2 aSeg;
          varying vec2 vSeg;
          void main() {
            vSeg = aSeg;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform float uT, uNext, uCalm;
          varying vec2 vSeg;
          void main() {
            float now = 1.0 - step(0.5, abs(vSeg.x - uNext));
            float past = step(vSeg.x, uNext - 0.5);
            float w = pow(0.5 + 0.5 * cos(vSeg.y * 0.42 - uT * 3.0), 4.0);
            float a = now * mix(0.55 + 0.45 * w, 0.9, uCalm) + past * 0.2;
            if (a < 0.01) discard;
            gl_FragColor = vec4(mix(vec3(1.0, 0.66, 0.22), vec3(1.0, 0.9, 0.6), w) * (1.0 + 0.5 * now * w), a);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    daftar.forEach(([x, y, z, r], i) => {
      o.position.set(x, y, z);
      o.rotation.y = r;
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [daftar]);
  useFrame(({ clock }) => {
    mat.uniforms.uNext.value = Math.max(1, at + 1);
    mat.uniforms.uCalm.value = isMotionOff() ? 1 : 0;
    mat.uniforms.uT.value = clock.elapsedTime;
  });
  return <instancedMesh ref={ref} args={[geo, mat, daftar.length]} userData={SOFT} raycast={noRay} />;
}

const TITIK_GEO = new THREE.SphereGeometry(1, 10, 8);
export function Titik({ T }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    ref.current.position.y = 0.62 + 0.05 * Math.sin(t * 1.4);
    ref.current.scale.setScalar(0.034 * (1 + 0.2 * Math.sin(t * 2.6)));
  });
  return (
    <mesh ref={ref} geometry={TITIK_GEO} position={[T.x, 0.62, T.z]} scale={0.034} userData={SOFT} raycast={noRay}>
      <meshBasicMaterial color="#ffe6b0" toneMapped={false} />
    </mesh>
  );
}

/** Cahaya tinggi di perhentian berikutnya, terlihat dari seberang jalan, dengan kelopak yang naik berputar. */
const TIANG_GEO = new THREE.CylinderGeometry(0.2, 0.3, 1, 20, 1, true).translate(0, 0.5, 0);
const DAUN_GEO = new THREE.CircleGeometry(0.045, 7).scale(0.6, 1, 1);
const KELOPAK_N = 9;
export function Pemandu({ T }) {
  const kel = useRef(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uK: { value: 1 } },
        vertexShader: `
          varying float vY; varying float vD;
          void main() {
            vY = position.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            // Menipis di tepi tabung dan saat didekati.
            vD = pow(abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz))), 1.6) * smoothstep(0.7, 2.6, -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uK;
          varying float vY; varying float vD;
          void main() {
            // clamp: di tepi segitiga vY bisa sedikit di atas 1, dan pow() bilangan negatif = NaN (layar hitam lewat bloom).
            gl_FragColor = vec4(vec3(1.0, 0.74, 0.36), uK * 0.5 * max(vD, 0.0) * pow(clamp(1.0 - vY, 0.0, 1.0), 1.5));
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    mat.uniforms.uK.value = (0.6 + 0.4 * uNight.value) * (0.85 + 0.15 * Math.sin(t * 1.7));
    for (let i = 0; i < KELOPAK_N; i++) {
      const f = (i / KELOPAK_N + t * 0.11) % 1;
      const a = f * 9 + i * 2.1;
      const r = 0.3 + 0.12 * Math.sin(f * 6 + i);
      o.position.set(Math.cos(a) * r, 0.1 + f * 1.9, Math.sin(a) * r);
      o.rotation.set(t * 1.3 + i, a, t + i * 2);
      o.scale.setScalar(Math.sin(f * Math.PI));
      o.updateMatrix();
      kel.current.setMatrixAt(i, o.matrix);
    }
    kel.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[T.x, 0.05, T.z]} userData={SOFT}>
      <mesh geometry={TIANG_GEO} material={mat} scale={[1, T.tinggi ?? 3.2, 1]} userData={SOFT} raycast={noRay} />
      <instancedMesh ref={kel} args={[DAUN_GEO, undefined, KELOPAK_N]} frustumCulled={false} userData={SOFT} raycast={noRay}>
        <meshBasicMaterial color="#ffb7a0" side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

// ------------------------------------------------------------ rampak

// Empat penari lagi: dua di samping panggung, dua di belakangnya.
const BARIS = [[-1.3, 0.05], [1.3, 0.05], [-0.72, -1.02], [0.72, -1.02]];
const SKALA = 0.74;

function Penari({ dx, dz, i, on, night }) {
  const ref = useRef(null);
  const beat = useRef(-1);
  const k = useRef(0);
  useEffect(() => {
    if (!on) return undefined;
    const t = [0, 4.4, 8.8, 13.2].map((s) => setTimeout(() => (beat.current = 1), s * 1000));
    return () => t.forEach(clearTimeout);
  }, [on]);
  useFrame((_, dt) => {
    // Muncul bergantian, lalu mengecil lagi saat tariannya selesai.
    k.current = Math.min(1, Math.max(-0.25 * i, k.current + (on ? dt : -dt) * 0.8));
    const e = Math.max(0, k.current);
    const s = SKALA * e * e * (3 - 2 * e);
    ref.current.visible = s > 0.01;
    ref.current.scale.setScalar(Math.max(0.001, s));
    ref.current.position.set(TARI.x + dx - TARI.x * s, -0.1, TARI.z + dz - TARI.z * s);
  });
  return (
    <group ref={ref} visible={false} userData={SOFT}>
      <Selendang beat={beat} night={night} />
    </group>
  );
}

function Rampak({ on, night }) {
  const [ada, setAda] = useState(on);
  useEffect(() => {
    if (on) {
      setAda(true);
      // Kendang dan selendang panggung utama ikut, tiga putaran lagi.
      const t = [0, 4.4, 8.8, 13.2].map((s) => setTimeout(() => window.dispatchEvent(new CustomEvent('arme:bandung', { detail: 'tari' })), s * 1000));
      return () => t.forEach(clearTimeout);
    }
    const t = setTimeout(() => setAda(false), 3000);
    return () => clearTimeout(t);
  }, [on]);
  return ada ? BARIS.map(([dx, dz], i) => <Penari key={i} dx={dx} dz={dz} i={i} on={on} night={night} />) : null;
}

// ------------------------------------------------------------ uap

// [x, y, z, sebaran, naik, ukuran, jumlah, pekat]
const SUMBER = [
  [FALL_X, -0.02, 1.5, 0.34, 0.55, 0.4, 14, 0.22],
  [GEROBAK.x, 0.62, GEROBAK.z, 0.1, 0.5, 0.15, 7, 0.26],
];
export function Uap({ night, sumber = SUMBER }) {
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(1810);
    const pos = [];
    const a = [];
    const b = [];
    for (const [x, y, z, sp, up, size, n, dense] of sumber) {
      for (let i = 0; i < n; i++) {
        const w = rnd() * 6.283;
        const r = sp * Math.sqrt(rnd());
        pos.push(x + Math.cos(w) * r, y, z + Math.sin(w) * r);
        a.push(rnd(), 0.07 + rnd() * 0.06, up * (0.7 + rnd() * 0.6), size * (0.7 + rnd() * 0.6));
        b.push(dense);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.Float32BufferAttribute(a, 4));
    g.setAttribute('aDense', new THREE.Float32BufferAttribute(b, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: { value: 0 }, uScale: { value: 800 }, uNight: { value: 0 } },
      vertexShader: `
        attribute vec4 aRnd; attribute float aDense;
        uniform float uT, uScale;
        varying float vA;
        void main() {
          float f = fract(aRnd.x + uT * aRnd.y);
          vec3 p = position;
          p.y += f * aRnd.z;
          p.x += 0.18 * f * sin(aRnd.x * 40.0 + uT * 0.4) + 0.12 * f * f;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(aRnd.w * (0.5 + 0.9 * f) * uScale / max(0.4, -mv.z), uScale * 0.4);
          // Menipis saat kamera menembusnya.
          vA = aDense * smoothstep(0.0, 0.2, f) * (1.0 - smoothstep(0.45, 1.0, f)) * smoothstep(0.4, 1.3, -mv.z);
        }`,
      fragmentShader: `
        uniform float uNight;
        varying float vA;
        void main() {
          float r = length(gl_PointCoord * 2.0 - 1.0);
          float a = vA * smoothstep(1.0, 0.0, r);
          if (a < 0.004) discard;
          gl_FragColor = vec4(mix(vec3(1.0, 0.96, 0.9), vec3(0.4, 0.42, 0.52), uNight), a);
          #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, [sumber]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(({ clock, camera, gl }) => {
    if (!isMotionOff()) mat.uniforms.uT.value = clock.elapsedTime;
    mat.uniforms.uNight.value = night;
    mat.uniforms.uScale.value = gl.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  });
  return <points geometry={geo} material={mat} frustumCulled={false} userData={SOFT} raycast={noRay} />;
}

// ------------------------------------------------------------ pulau

export default function JejakKecil() {
  const { at, rampak } = useSyncExternalStore(subscribeJejak, getJejak);
  const night = nightOf(useTownHour());
  const [dekat, setDekat] = useState(false);
  const st = useRef({ t: 0, on: false, teks: 0, akhir: 0, jemput: false, tahan: 0 });
  useEffect(() => () => setJejak({ teks: null, rampak: false }), []);
  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    if (s.tahan > 0 && tahanKereta(clock.elapsedTime, dt, 'bandung')) s.tahan -= dt;
    if (s.akhir > 0) {
      s.akhir -= dt;
      if (s.akhir <= 0) setJejak({ rampak: false });
    }
    if (s.teks > 0) {
      s.teks -= dt;
      if (s.teks <= 0) {
        const habis = getJejak().teks;
        const lanjut = { rampak: SAMBUNG, berangkat: PENUTUP }[habis?.id] ?? null;
        setJejak({ teks: lanjut });
        s.teks = lanjut ? LAMA_TEKS : 0;
      }
    }
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.15;
    const p = worldToBandung(camera.position.x, camera.position.z);
    // Tempat singgah di sepanjang Jalan Lingkar (singgah.js), di luar urutan jejak.
    const T = bandungReady() && camera.position.y < 1.4 && !getJejak().teks ? singgahDi(p.x, p.z) : null;
    if (T) {
      setJejak({ teks: T });
      s.teks = LAMA_TEKS;
    }
    const on = bandungReady() && Math.hypot(p.x, p.z) < 19;
    if (on !== s.on) {
      s.on = on;
      setDekat(on);
    }
    // Hanya pejalan kaki di dataran, bukan kamera peta di atasnya.
    if (!on || camera.position.y > 1.4) return;
    // Masuk lorong stasiun: keretanya datang menjemput, lalu menunggu.
    if (!s.jemput && getJejak().at === LANGKAH.length - 2 && p.z < -6.3 && Math.abs(p.x - TARI.x) < 1.9) {
      s.jemput = true;
      s.tahan = 25;
      jemputKereta(clock.elapsedTime, 'bandung', 7);
    }
    // Judul pulau dulu, baru jejak pertamanya.
    if (getKisah().judul) return;
    if (baruLanjut('bandung')) kabari('Ceritanya dilanjutkan', 'Ikuti cahaya ke perhentian berikutnya.');
    if (sampai(p.x, p.z)) {
      s.teks = LAMA_TEKS;
      if (LANGKAH[getJejak().at].id === 'rampak') s.akhir = LAMA_RAMPAK;
      if (LANGKAH[getJejak().at].id === 'berangkat') gadisBerangkat();
    }
  });
  if (!dekat) return null;
  const next = LANGKAH[at + 1];
  return (
    <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]} userData={SOFT}>
      <Telapak at={at} />
      {next && at >= 0 && <Titik T={next} />}
      {next && <Pemandu T={next} />}
      <Rampak on={rampak} night={night} />
      <Uap night={night} />
    </group>
  );
}
