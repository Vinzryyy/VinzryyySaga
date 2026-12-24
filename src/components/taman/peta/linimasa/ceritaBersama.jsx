/**
 * Bagian yang sama untuk adegan cerita berjejak (jejakBersama.js): pemeriksa
 * jarak, cahaya penuntun, malam pinjaman, dan pendar tanpa lampu sungguhan.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { pinjamJam, townHour } from '../dayClock';
import { kabari } from '../walk/jelajah';
import { baruLanjut } from './ceritaPulau';
import { Pemandu, Telapak, Titik } from './JejakKecil';
import { LAMA_TEKS } from './jejak';
import { linimasaGroundY, railDist } from './layout';

export const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
export const ayem = () => null;

/**
 * Menjalankan satu cerita selama pengunjung dekat. `tinggi`: batas mata di atas
 * tanah (kamera peta tidak dihitung). `tiap(x, y, z, dt, play)` tiap 0,1 detik;
 * `tiba(T, play)` saat satu perhentian tercapai. Kembalian: [dekat, play].
 */
export function useCerita({ id, pusat, jauh = 13, tinggi = 2.2, langkah, get, set, sampai, boleh, tiap, tiba }) {
  const camera = useThree((s) => s.camera);
  const [dekat, setDekat] = useState(false);
  const st = useRef({ t: 0, on: false, teks: 0, k: null });
  const play = useMemo(() => {
    const pos = new THREE.Vector3();
    return (name, x, y, z, note, keras = 1) => {
      const s = trainSfxSpace(camera, pos.set(x, y, z), 12);
      playTrainSfx(name, s.level * keras, s.pan, note);
    };
  }, [camera]);
  useEffect(() => () => set({ teks: null }), [set]);
  useFrame((_, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    // Kalimat baru (dari mana pun datangnya) tampil selama LAMA_TEKS.
    const { teks } = get();
    if (teks !== s.k) {
      s.k = teks;
      s.teks = teks ? LAMA_TEKS : 0;
    } else if (teks) {
      s.teks -= dt;
      if (s.teks <= 0) set({ teks: null });
    }
    s.t += dt;
    if (s.t < 0.1) return;
    const lama = s.t;
    s.t = 0;
    const { x, y, z } = camera.position;
    const on = Math.hypot(x - pusat.x, z - pusat.z) < jauh;
    if (on !== s.on) {
      s.on = on;
      setDekat(on);
      if (!on && get().at === langkah.length - 1) set({ usai: true });
    }
    if (!on || y > tinggi || railDist(x, z) < 0.62 || (boleh && !boleh())) return;
    if (baruLanjut(id)) kabari('Ceritanya dilanjutkan', 'Ikuti cahaya ke perhentian berikutnya.');
    tiap?.(x, y, z, lama, play);
    const T = sampai(x, z);
    if (T) tiba?.(T, play);
  });
  return [dekat, play];
}

/** Telapak dan cahaya ke perhentian berikutnya. */
export function Penuntun({ at, langkah, telapak, tutup = false }) {
  const T = langkah[at + 1];
  const y = T ? Math.max(0, linimasaGroundY(T.x, T.z) ?? 0) : 0;
  return (
    <>
      <Telapak at={at} daftar={telapak} />
      {T && T.via !== null && !tutup && (
        <group key={T.id} position={[0, y, 0]}>
          {at >= 0 && <Titik T={T} />}
          <Pemandu T={T} />
        </group>
      )}
    </>
  );
}

const GELAP_MS = 900;
/** Selama `aktif`, jam kota meminjam `jam`; layar gelap sejenak di antaranya kecuali `diam`. */
export function JamCerita({ aktif, jam, perlu, set, diam = false }) {
  useEffect(() => {
    if (!aktif || !perlu(townHour())) return undefined;
    let b;
    const a = setTimeout(() => {
      pinjamJam(jam);
      if (!diam) b = setTimeout(() => set({ padam: false }), 500);
    }, diam ? 0 : GELAP_MS);
    if (!diam) set({ padam: true });
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      if (!diam) set({ padam: false });
      pinjamJam(null);
    };
    // jam, perlu, dan diam tetap selama satu cerita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif, set]);
  return null;
}
export const belumMalam = (h) => h < 18.8 && h >= 4.5;

// ------------------------------------------------------------ pendar

/**
 * Titik-titik pendar tambah: posisi [x, y, z], warna, ukuran dunia. Terangnya
 * ditulis pemakai ke `terang.current[i]` (0..1) tiap frame.
 */
export function Pendar({ titik, terang, diam = 0 }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const c = new THREE.Color();
    g.setAttribute('position', new THREE.Float32BufferAttribute(titik.flatMap((t) => t.p), 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(titik.flatMap((t) => c.set(t.w).toArray()), 3));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(titik.map((t) => t.u), 1));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(titik.map(() => diam), 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uS: { value: 800 } },
      vertexShader: `attribute vec3 aW; attribute float aU, aK; uniform float uS; varying vec3 vW;
        void main() { vW = aW * aK; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aU * uS / max(0.3, -mv.z), 420.0); }`,
      fragmentShader: `varying vec3 vW;
        void main() { float r = length(gl_PointCoord * 2.0 - 1.0); float a = pow(max(0.0, 1.0 - r), 2.2) * 0.75 + smoothstep(0.16, 0.06, r); gl_FragColor = vec4(vW * a, a);
          #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, [titik, diam]);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame(({ size, viewport, camera }) => {
    mat.uniforms.uS.value = (size.height * viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    if (!terang) return;
    geo.attributes.aK.array.set(terang.current);
    geo.attributes.aK.needsUpdate = true;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} userData={SOFT} raycast={ayem} />;
}

/** Bahan sinar tambah untuk kerucut atau tiang cahaya (y lokal 0..1 = pangkal ke ujung). */
export function bahanSinar(warna, kuat, pangkat = 1.4) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uK: { value: 0 }, uW: { value: new THREE.Color(warna) } },
    vertexShader: 'varying float vY; varying float vD; void main() { vY = clamp(position.y, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uK; uniform vec3 uW; varying float vY; varying float vD; void main() { float a = uK * ${kuat.toFixed(2)} * pow(clamp(1.0 - vY, 0.0, 1.0), ${pangkat.toFixed(2)}) * pow(clamp(vD, 0.0, 1.0), 1.5); gl_FragColor = vec4(uW * a, a); }`,
  });
}
export const detak = (clock) => (isMotionOff() ? 0 : clock.elapsedTime);
