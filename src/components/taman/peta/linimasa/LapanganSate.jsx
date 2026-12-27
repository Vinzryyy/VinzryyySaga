/**
 * Lapangan di depan Gedung Sate, angkot dan motor yang mengelilingi pulau dan
 * berhenti untuk pejalan, air mancur, dan enam bulatan sate yang dinyalakan
 * satu per satu. Hitungannya di lapangan.js.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { makeRng } from '../../kit/rng';
import { kabari } from '../walk/jelajah';
import { AIR_MANCUR, tepiLingkaran } from './airBandung';
import { LAPANGAN, SATE } from './bandung';
import { uNight } from './cahayaBandung';
import { PUTARAN, acara, ketukan, putaranKendang } from './irama';
import { BULATAN, LAGU_SATE, LAMA_PESTA, NADA_SATE, sentuhBulatan } from './lapangan';
import { letakRaya, tinggiRaya } from './lingkar';
import { getarLalin, lalin, langkahLalin } from './naikAngkot';

const SOFT = { walkIgnore: true, noCast: true };
const ayem = () => null;

// ------------------------------------------------------------ lalu lintas

const SOROT = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  // Memudar habis sebelum tepi bidangnya, ke depan maupun ke samping.
  const px = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const u = x / 63;
    const w = Math.abs(y / 31.5 - 1) / (0.35 + 0.6 * u);
    const a = Math.max(0, 1 - w * w) ** 2 * (1 - u) ** 1.6 * Math.min(1, u * 9);
    px.data.set([255, 226, 160, 230 * a], (y * 64 + x) * 4);
  }
  g.putImageData(px, 0, 0);
  return new THREE.CanvasTexture(c);
})();
const SOROT_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);

/** Kendaraan ke-i di Jalan Lingkar. `moncong`: jarak lampu depannya dari tengah. */
export function Kendaraan({ i, geometry, dalam, material, moncong, lebar, play, badan }) {
  const ref = useRef(null);
  const luar = useRef(null);
  const kabin = useRef(null);
  const lampu = useMemo(() => new THREE.MeshBasicMaterial({ map: SOROT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), []);
  useEffect(() => () => lampu.dispose(), [lampu]);
  useFrame(({ clock, camera }, dt) => {
    langkahLalin(clock.elapsedTime, camera, dt, (A) => {
      const L = letakRaya(A.s);
      play?.('klakson', L.x, 0.6, L.z);
    });
    const k = lalin[i];
    const L = letakRaya(k.s);
    const o = ref.current;
    const t = clock.elapsedTime;
    k.k = (k.k ?? 0) + (L.k * k.v * k.v * 0.6 - (k.k ?? 0)) * Math.min(1, dt * 5);
    o.position.set(L.x, tinggiRaya(L.x, L.z) + 0.004 + getarLalin(t, i, k.v), L.z);
    // Motor rebah ke dalam tikungan.
    o.rotation.set(k.jenis === 'motor' ? Math.max(-0.35, Math.min(0.35, k.k ?? 0)) : 0, L.yaw, 0, 'YXZ');
    // Dari dalam yang tampak kabinnya, bukan cangkang luarnya.
    luar.current.visible = !k.naik;
    if (kabin.current) kabin.current.visible = !!k.naik;
    lampu.opacity = 0.75 * uNight.value;
  });
  return (
    <group ref={ref} userData={{ walkActor: badan }}>
      <mesh ref={luar} geometry={geometry} material={material} castShadow receiveShadow />
      {dalam && <mesh ref={kabin} geometry={dalam} material={material} visible={false} userData={SOFT} raycast={ayem} />}
      <mesh geometry={SOROT_GEO} material={lampu} position={[moncong, 0.012, 0]} scale={[1.5, 1, lebar]} userData={SOFT} raycast={ayem} />
    </group>
  );
}

// ------------------------------------------------------------ air mancur

const KOLAM_GEO = tepiLingkaran(new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2), 0.62).translate(LAPANGAN.x, 0.155, LAPANGAN.z);
const MANGKUK_GEO = tepiLingkaran(new THREE.CircleGeometry(0.235, 28).rotateX(-Math.PI / 2), 0.235).translate(LAPANGAN.x, 0.455, LAPANGAN.z);

function Pancuran({ pesta, lite }) {
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(1920);
    const a = [];
    const JET = 18;
    const TETES = lite ? 22 : 48;
    for (let j = 0; j <= JET; j++) for (let k = 0; k < (j === JET ? TETES * 3 : TETES); k++) a.push(j === JET ? -1 : j / JET, (k + rnd()) / TETES, rnd(), rnd());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((a.length / 4) * 3), 3));
    g.setAttribute('aJet', new THREE.Float32BufferAttribute(a, 4));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: { value: 0 }, uPesta: { value: 0 }, uKetuk: { value: 0 }, uNight: uNight, uScale: { value: 800 } },
      vertexShader: `
        attribute vec4 aJet;
        uniform float uT, uPesta, uScale, uKetuk;
        varying float vA; varying float vW;
        void main() {
          float f = fract(aJet.y + uT * 0.85);
          float th = aJet.x * 6.2832;
          float tengah = step(aJet.x, -0.5);
          // Tinggi tiap pancuran berayun mengelilingi kolam saat menari.
          float tari = 0.5 + 0.5 * sin(uT * 2.6 + th * 2.0);
          float H = mix(0.3, 0.3 + 0.9 * tari * abs(sin(th)), uPesta);
          H = mix(H, mix(0.34, 0.56 + 0.12 * sin(uT * 1.7), uPesta), tengah);
          H *= mix(1.0, 0.72 + 0.5 * uKetuk, uPesta);
          float r = mix(mix(0.56, 0.2, f), 0.05 * f, tengah);
          th += tengah * aJet.z * 6.2832 + uPesta * 0.5 * sin(uT * 1.3) * f * (1.0 - tengah);
          vec3 p = vec3(cos(th) * r, mix(0.16, 0.46, tengah) + 4.0 * H * f * (1.0 - f), sin(th) * r);
          p += (vec3(aJet.z, aJet.w, fract(aJet.z * 7.0)) - 0.5) * 0.05 * f;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((0.011 + 0.013 * f) * uScale / max(0.3, -mv.z), 1.0, 16.0);
          vA = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.82, 1.0, f));
          vW = fract(aJet.x * 3.0 + uT * 0.08);
        }`,
      fragmentShader: `
        uniform float uPesta, uNight;
        varying float vA; varying float vW;
        void main() {
          float d = length(gl_PointCoord * 2.0 - 1.0);
          float a = vA * smoothstep(1.0, 0.25, d) * 0.72;
          if (a < 0.01) discard;
          vec3 c = mix(vec3(0.93, 0.98, 1.0), vec3(0.5, 0.64, 0.82), uNight);
          vec3 warna = mix(mix(vec3(1.0, 0.72, 0.35), vec3(1.0, 0.5, 0.62), smoothstep(0.0, 0.5, vW)), vec3(0.62, 0.8, 1.0), smoothstep(0.5, 1.0, vW));
          gl_FragColor = vec4(mix(c, warna, uPesta * mix(0.35, 0.85, uNight)), a);
          #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, [lite]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(({ clock, camera, gl }, dt) => {
    const u = mat.uniforms;
    if (!isMotionOff()) u.uT.value = clock.elapsedTime;
    // Tinggi pancurannya melonjak di tiap pukulan berat kendang.
    const pukul = pesta.current > 0 ? ketukan(LAMA_PESTA - pesta.current - 0.9) : 0;
    u.uKetuk.value += (pukul - u.uKetuk.value) * Math.min(1, dt * 14);
    u.uPesta.value += ((pesta.current > 0 ? 1 : 0) - u.uPesta.value) * Math.min(1, dt * 1.6);
    u.uScale.value = gl.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  });
  return <points geometry={geo} material={mat} position={[LAPANGAN.x, 0, LAPANGAN.z]} frustumCulled={false} userData={SOFT} raycast={ayem} />;
}

// ------------------------------------------------------------ bulatan sate

const BULAT_GEO = new THREE.SphereGeometry(0.056, 16, 12);
const SINAR = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,236,190,1)');
  r.addColorStop(0.25, 'rgba(255,196,96,.5)');
  r.addColorStop(1, 'rgba(255,170,70,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
// Letak bulatan di tusuk menara (pulau_bandung.py, gedung_sate).
const tinggiBulatan = (k) => SATE.puncak + 0.075 + k * 0.1;

function Bulatan({ nyala, pesta }) {
  const isi = useRef([]);
  const sinar = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let k = 0; k < BULATAN; k++) {
      const m = isi.current[k];
      const s = sinar.current[k];
      if (!m || !s) continue;
      const sasaran = k < nyala.current ? 1 : 0;
      const e = (m.userData.e = (m.userData.e ?? 0) + (sasaran - (m.userData.e ?? 0)) * 0.12);
      m.visible = s.visible = e > 0.01;
      const denyut = pesta.current > 0 && !isMotionOff() ? 1 + 0.35 * Math.sin(t * 6 - k * 0.9) : 1;
      m.scale.setScalar(0.6 + 0.45 * e);
      s.scale.setScalar(0.25 * e * denyut);
      s.material.opacity = 0.9 * e;
    }
  });
  return Array.from({ length: BULATAN }, (_, k) => (
    <React.Fragment key={k}>
      <mesh ref={(m) => (isi.current[k] = m)} geometry={BULAT_GEO} position={[SATE.x, tinggiBulatan(k), SATE.z]} visible={false} userData={{ ...SOFT }} raycast={ayem}>
        <meshBasicMaterial color="#ffd98a" toneMapped={false} />
      </mesh>
      <sprite ref={(m) => (sinar.current[k] = m)} position={[SATE.x - 0.05, tinggiBulatan(k), SATE.z]} visible={false} userData={SOFT} raycast={ayem}>
        <spriteMaterial map={SINAR} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    </React.Fragment>
  ));
}

/** Air mancur dan bulatan sate; `play` = pembunyi suara pulau. */
export function MainanSate({ play, lite }) {
  const nyala = useRef(0);
  const pesta = useRef(0);
  useEffect(() => {
    let lagu = [];
    const on = (e) => {
      if (e.detail !== 'lampu') return;
      const S = sentuhBulatan(nyala.current, pesta.current > 0);
      if (!S) return;
      nyala.current = S.n;
      play('angklung', SATE.x - 2, 2, SATE.z, NADA_SATE[S.n - 1]);
      if (S.pesta) {
        pesta.current = LAMA_PESTA;
        // Nada menumpang di irama kendang (satu ketuk 0,42 detik).
        lagu = LAGU_SATE.map(([at, f]) => setTimeout(() => play('angklung', LAPANGAN.x, 0.8, LAPANGAN.z, f), 900 + at * 1050));
        const kendang = putaranKendang(Math.floor((LAMA_PESTA - 1) / PUTARAN));
        lagu.push(...kendang.map(([at, b]) => setTimeout(() => play(b === 'gong' ? 'gong' : 'kendang', LAPANGAN.x, 0.5, LAPANGAN.z, b), 900 + at * 1000)));
        kabari('Enam bulatan menyala', 'Air mancur dan anak-anaknya ikut menari.');
      } else kabari(`Bulatan ${S.n} dari ${BULATAN}`, S.n === 1 ? 'Lihat puncak menaranya.' : 'Teruskan sampai ke ujung tusuknya.');
    };
    window.addEventListener('arme:bandung', on);
    return () => {
      lagu.forEach(clearTimeout);
      window.removeEventListener('arme:bandung', on);
    };
  }, [play]);
  useEffect(
    () => () => {
      acara.k = 0;
    },
    [],
  );
  useFrame((_, dt) => {
    acara.k += ((pesta.current > 0 ? 1 : 0) - acara.k) * Math.min(1, dt * 2);
    if (pesta.current <= 0) return;
    pesta.current -= dt;
    if (pesta.current <= 0) nyala.current = 0;
  });
  return (
    <>
      <mesh geometry={KOLAM_GEO} material={AIR_MANCUR} userData={SOFT} />
      <mesh geometry={MANGKUK_GEO} material={AIR_MANCUR} userData={SOFT} />
      <Pancuran pesta={pesta} lite={lite} />
      <Bulatan nyala={nyala} pesta={pesta} />
    </>
  );
}

// ------------------------------------------------------------ bola anak-anak

const BOLA_GEO = new THREE.IcosahedronGeometry(0.085, 2);
/** Bola yang dilempar bolak-balik; irama yang sama dipakai lengan anaknya (WargaBandung). */
export const LEMPAR = 1.7;
export function BolaLempar({ a, b, y0 }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0.4 * LEMPAR : clock.elapsedTime;
    const u = (t / LEMPAR) % 2;
    const f = Math.min(1, (u % 1) / 0.72);
    const [p, q] = u < 1 ? [a, b] : [b, a];
    ref.current.position.set(p[0] + (q[0] - p[0]) * f, y0 + 0.36 + 2.2 * f * (1 - f), p[1] + (q[1] - p[1]) * f);
    ref.current.rotation.set(t * 4, t * 2.6, 0);
  });
  return (
    <mesh ref={ref} geometry={BOLA_GEO} castShadow userData={{ walkIgnore: true }} raycast={ayem}>
      <meshStandardMaterial color="#e2503c" roughness={0.55} flatShading />
    </mesh>
  );
}
