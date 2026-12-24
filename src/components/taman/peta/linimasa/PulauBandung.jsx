/**
 * Pulau Bandung (scripts/blender/pulau_bandung.py; letak di bandung.js).
 *
 * Dua tahap muat (islandLoad.js): tanah, pohon, dan air menyusul di latar;
 * toko, angkot, paviliun, jembatan baru dimuat saat didekati. Batas berdiri
 * menyala setelah tanah dan jembatannya benar-benar ada.
 *
 * Malam: kaca toko, lampu jalan, dan lentera jalur kawah menyala; cahayanya
 * jatuh ke benda di sekitarnya lewat cahayaBandung.js. Air dan jendela di
 * airBandung.js, warga di WargaBandung.jsx.
 */
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useBakedProps } from '../../kit/BakedProps';
import { pisahGeometri } from '../../kit/pisahGeometri';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { ModelBoundary, modelUrl, useBakedGeometry } from '../BakedModel';
import { nightOf, useTownHour } from '../dayClock';
import { getIslandLoad, subscribeIslandLoad } from './islandLoad';
import {
  ANAK_BOLA,
  ANGKOT,
  BANDUNG,
  BOLA_BATU,
  BRIDGE,
  CRATER,
  MATA_AIR,
  worldToBandung,
  DEK,
  FALL_X,
  GEROBAK,
  GUNDUL,
  JALAN_Z,
  GAPURA,
  JPO,
  HALTE_BUS,
  LAMPU_TAMAN,
  LAMPU_X,
  LAPANGAN,
  LAMPU_Z,
  LENTERA_JALUR,
  LUKISAN_BRAGA,
  PAPAN,
  PAPAN_BRAGA,
  PAVILION,
  PIJAK,
  REL_Z,
  PIKNIK,
  SATE,
  SAUNG,
  TARI,
  TITIAN,
  TOKO,
  TOKO_Z,
  TRAIL,
  bandungH,
  bandungInset,
  bandungPlants,
  bandungToWorld,
  diAspal,
  onRailBed,
  riverX,
  setBandungReady,
  tepiJurang,
  titianY,
} from './bandung';
import { BATU_GLSL, DINDING_JPO_GLSL, DINDING_SATE_GLSL, TOKO_TIMBUL, TOKO_TUA_GLSL, GLOW, KAWAH, TIRAI, uKabut, KOLAM, SUMBER_AIR, SUNGAI, TANAH_GLSL, batuLit, geometriKaca, tepiLingkaran, uAir } from './airBandung';
import { lampLit, uNight } from './cahayaBandung';
import KisahBandung from './LampionKisah';
import { RAIL, STATIONS } from './layout';
import { Ballast, Hidup, Selendang } from './bandungHidup';
import KoleksiBandung, { Lukisan, Pesan, Mural, Poster, Reaksi } from './bandungReaksi';
import { MEJA_KOPI, PAGAR_KAWAH, PAYUNG, PIRINGAN, POT_JALAN } from './bandungSentuh';
import WargaBandung from './WargaBandung';
import { BolaLempar, Kendaraan, MainanSate } from './LapanganSate';
import { HALTE } from './lapangan';
import { KENDANG } from './irama';
import { basahi } from '../cuaca';
import { roundedBox } from '../../kit/geometry';
import { withNatureDetail } from '../../kit/natureDetail';
import { makeRng } from '../../kit/rng';
import { NYATA, TumbuhanNyata } from './tumbuhanNyata';

const SOFT = { walkIgnore: true, noCast: true };

// ------------------------------------------------------------ cahaya malam

const BULB = new THREE.MeshStandardMaterial({ color: '#ffe3a0', emissive: '#ffc766', emissiveIntensity: 2.2 });
const WIRE = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.85 });
const STONE = batuLit('#7d7568');
const PALANG = batuLit('#5a321f');
const BAMBU = batuLit('#b8975a', 0.7);
const TALI = batuLit('#8a6a44');

// ------------------------------------------------------------ air

const FALL = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  fog: true,
  uniforms: THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    { uTime: { value: 0 }, uLight: { value: 1 }, uA: { value: new THREE.Color('#6fb9cb') }, uB: { value: new THREE.Color('#f4fcff') } },
  ]),
  vertexShader: `
    varying vec3 vP;
    #include <fog_pars_vertex>
    void main() {
      vP = position;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform float uTime, uLight;
    uniform vec3 uA, uB;
    varying vec3 vP;
    #include <fog_pars_fragment>
    float h(vec2 q) { return fract(sin(dot(q, vec2(12.9, 78.2))) * 43758.5); }
    float n(vec2 q) {
      vec2 i = floor(q), f = fract(q);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      float x = (vP.x - (${FALL_X.toFixed(2)})) * 26.0;
      float y = (vP.y - vP.z) * 1.6 + uTime * 2.6;
      float s = n(vec2(x, y)) * 0.6 + n(vec2(x * 2.3, y * 1.7)) * 0.4;
      float e = smoothstep(0.12, 0.3, abs(vP.x - (${FALL_X.toFixed(2)})));
      s = smoothstep(0.42, 0.72, s + 0.25 * e + 0.3 * smoothstep(0.6, -0.1, vP.y) * step(vP.z, 2.0));
      gl_FragColor = vec4(mix(uA, uB, s) * uLight, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});

/** Pita air menyusuri titik [x, y, z, lebar relatif]. */
function ribbon(pts, w) {
  const pos = [];
  const ix = [];
  pts.forEach(([x, y, z, k = 1], i) => {
    pos.push(x - (w * k) / 2, y, z, x + (w * k) / 2, y, z);
    if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    ix.reverse();
    g.setIndex(ix);
    g.computeVertexNormals();
  }
  return g;
}
const FALL_GEO = ribbon(
  [[3.45, 3.4], [3.45, 2.3], [3.38, 2.1], [3.1, 1.93, 1.05], [2, 1.78, 1.15], [0.9, 1.68, 1.25], [-0.12, 1.62, 1.4]].map(([y, z, k]) => [FALL_X, y, z, k]),
  0.46,
);
const RIVER_GEO = (() => {
  // Lima titik per irisan: aTepi 1 di tepi, 0 di tengah.
  const pos = [];
  const tepi = [];
  const ix = [];
  let k = 0;
  for (let z = 1.2; bandungInset(FALL_X, z) > -0.08; z -= 0.15, k++) {
    for (let j = -2; j <= 2; j++) {
      pos.push(riverX(z) + j * 0.15, -0.1, z);
      tepi.push(Math.abs(j) / 2);
    }
    if (k) for (let j = 0; j < 4; j++) ix.push(5 * k - 5 + j, 5 * k - 4 + j, 5 * k + j, 5 * k - 4 + j, 5 * k + 1 + j, 5 * k + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTepi', new THREE.Float32BufferAttribute(tepi, 1));
  g.setIndex(ix);
  return g;
})();
// Ujung sungai: terjun kecil dari tepi pulau ke laut.
const MUARA_GEO = (() => {
  let z = -8;
  while (bandungInset(riverX(z), z) > 0.02) z -= 0.02;
  return ribbon([[0.3, -0.1], [0.05, -0.1, 1], [-0.12, -0.14, 1], [-0.27, -0.4, 1.05], [-0.36, -0.9, 1.15], [-0.42, -1.78, 1.3]].map(([dz, y, k]) => [riverX(z), y, z + dz, k]), 0.56);
})();
const POOL_GEO = tepiLingkaran(new THREE.CircleGeometry(0.62, 36).rotateX(-Math.PI / 2), 0.62).translate(FALL_X, -0.098, 1.35);
const BIBIR_GEO = new THREE.BoxGeometry(0.95, 0.13, 0.12);
const MATA_AIR_GEO = tepiLingkaran(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2), 0.62).translate(MATA_AIR.x, MATA_AIR.y, MATA_AIR.z);
const LAKE_GEO = tepiLingkaran(new THREE.RingGeometry(0.001, 1.8, 72, 6).rotateX(-Math.PI / 2), 1.62).scale(CRATER.lebar, 1, CRATER.dalam).translate(CRATER.x, CRATER.y, CRATER.z);

const MIST = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,255,255,.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
// [x, y, z, lebar, tebal]
const MISTS = [[-3, 2.2, 2.4, 3.8, 0.4], [2.9, 2.5, 2.9, 3.6, 0.3], [FALL_X, 0.15, 1.3, 1.6, 0.75], [FALL_X, 0.4, 1.45, 1.1, 0.6], [-4, 1.3, 2.2, 2.8, 0.35], [CRATER.x, CRATER.y + 0.5, CRATER.z + 0.6, 4.6, 0.35]];

/** Lapisan kabut melingkari sisi belakang danau, terbuka ke arah dek: [jarak, pekat]. */
const TIRAI_GEO = [[2.5, 0.98], [1.8, 0.88], [1.5, 0.8], [1.2, 0.5], [0.95, 0.25]].map(([d, pekat]) => {
  const pos = [];
  const kuat = [];
  const ix = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const a = -0.9 + (i / N) * (Math.PI + 1.8);
    const tepi = THREE.MathUtils.smoothstep(Math.sin(a), -0.65, 0.2);
    for (const y of [CRATER.y - 0.6, 9.8]) {
      pos.push(CRATER.x + Math.cos(a) * d * CRATER.lebar, y, CRATER.z + Math.sin(a) * d * CRATER.dalam);
      kuat.push(pekat * tepi);
    }
    if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPekat', new THREE.Float32BufferAttribute(kuat, 1));
  g.setIndex(ix);
  return g;
});

/** Dari dek, ujung Kawah Putih hilang di kabut; dari tempat lain kabutnya tidak digambar. */
function Kabut() {
  const grup = useRef();
  useFrame(({ camera }) => {
    const p = worldToBandung(camera.position.x, camera.position.z);
    const { smoothstep } = THREE.MathUtils;
    uKabut.value = (1 - smoothstep(Math.hypot(p.x - DEK.x, p.z - DEK.z), 0.8, 1.9)) * smoothstep(camera.position.y, DEK.y - 0.5, DEK.y + 0.3) * (1 - smoothstep(camera.position.y, DEK.y + 1.5, DEK.y + 3));
    if (grup.current) grup.current.visible = uKabut.value > 0.004;
  });
  return (
    <group ref={grup} visible={false} userData={SOFT}>
      {TIRAI_GEO.map((g, i) => (
        <mesh key={i} geometry={g} material={TIRAI} renderOrder={i - 9} userData={SOFT} raycast={() => null} />
      ))}
    </group>
  );
}

function Air({ night }) {
  const mist = useRef([]);
  useFrame(({ clock }) => {
    if (isMotionOff()) return;
    const t = clock.elapsedTime;
    FALL.uniforms.uTime.value = t;
    uAir.value = t;
    mist.current.forEach((m, i) => {
      if (m) m.position.x = MISTS[i][0] + Math.sin(t * 0.13 + i * 1.9) * (i === 2 || i === 3 ? 0.05 : 0.35);
    });
  });
  return (
    <group userData={SOFT}>
      <mesh geometry={FALL_GEO} material={FALL} userData={SOFT} />
      <mesh geometry={RIVER_GEO} material={SUNGAI} userData={SOFT} />
      <mesh geometry={MUARA_GEO} material={FALL} userData={SOFT} />
      {/* bibir gorong-gorong di bawah rel */}
      {[-1, 1].map((k) => (
        <mesh key={k} geometry={BIBIR_GEO} material={STONE} position={[riverX(REL_Z + k * 0.86), 0, REL_Z + k * 0.86]} userData={SOFT} />
      ))}
      <mesh geometry={POOL_GEO} material={KOLAM} userData={SOFT} />
      <mesh geometry={MATA_AIR_GEO} material={SUMBER_AIR} userData={SOFT} />
      <mesh geometry={LAKE_GEO} material={KAWAH} userData={SOFT} />
      <Kabut />
      {MIST &&
        MISTS.map(([x, y, z, s, o], i) => (
          <sprite key={i} ref={(m) => (mist.current[i] = m)} position={[x, y, z]} scale={[s, s * 0.32, 1]} userData={SOFT} raycast={() => null}>
            <spriteMaterial map={MIST} transparent opacity={o * (1 - 0.65 * night)} depthWrite={false} color="#fff1e2" />
          </sprite>
        ))}
    </group>
  );
}

// ------------------------------------------------------------ tanah & tanaman

function Tanah({ onReady }) {
  const { Tanah: geo } = useBakedGeometry('pulau-bandung-tanah');
  const mat = useMemo(
    () =>
      lampLit(withNatureDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'tanah-detail', { scale: 0.55, amp: 0.5, bump: 0.012, far: 10 }), {
        warna: TANAH_GLSL,
        kunci: 'tanah',
      }),
    [],
  );
  useEffect(() => {
    onReady(true);
    const kering = basahi(mat);
    return () => {
      kering();
      onReady(false);
      mat.dispose();
    };
  }, [mat, onReady]);
  return <mesh geometry={geo} material={mat} receiveShadow userData={SOFT} />;
}

const SOLID = new Set(['PinusA', 'PinusB', 'PohonUngu', 'PohonMerah']);
const FAR_TOO = new Set([...SOLID, 'TehA', 'TehB', 'Semak', 'BatuA', 'BatuB', 'BatuC']);

function Instances({ geometry, material, list, solid }) {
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
  // geometry/material sebagai prop, bukan args: ganti tekstur (LOD) tidak
  // membuat ulang mesh dan menghapus letak instansinya.
  return <instancedMesh ref={ref} geometry={geometry} material={material} args={[undefined, undefined, list.length]} receiveShadow userData={solid ? undefined : SOFT} />;
}

const kenaLampu = (m) => lampLit(m);
/** Tiap rumpun rumput lama jadi beberapa rumpun halus di sekelilingnya. */
function rumputHalus({ RumputA = [], RumputB = [] }, lite) {
  const rnd = makeRng(5150);
  return [...RumputA, ...RumputB].flatMap(([x, , z]) =>
    Array.from({ length: lite ? 1 : 3 }, () => {
      const [px, pz] = [x + (rnd() - 0.5) * 0.3, z + (rnd() - 0.5) * 0.3];
      return [px, bandungH(px, pz) - 0.005, pz, rnd() * 6.283, 0.65 + rnd() * 0.7, 1.0 + rnd() * 0.5];
    }).filter(([px, , pz]) => !diAspal(px, pz) && !onRailBed(px, pz)),
  );
}

function Tanaman({ lite, close }) {
  const baked = useBakedProps();
  const plants = useMemo(() => bandungPlants(lite), [lite]);
  const nyata = useMemo(() => {
    const { RumputA, RumputB, ...rest } = plants;
    return { ...rest, Rumput: rumputHalus({ RumputA, RumputB }, lite) };
  }, [plants, lite]);
  if (!baked) return null;
  lampLit(baked.material, { doubleSide: true });
  const batu = Object.entries(plants).map(([name, list]) =>
    baked.geo[name] && !NYATA.has(name) && (close || FAR_TOO.has(name)) ? (
      <Instances key={name} geometry={baked.geo[name]} material={baked.material} list={list} solid={SOLID.has(name)} />
    ) : null,
  );
  return (
    <>
      {batu}
      <TumbuhanNyata tanaman={nyata} lite={lite} dekat={close} kunci="bandung" bungkus={kenaLampu} />
    </>
  );
}

/** Batu gepeng bersisi tak rata; muka atas lebih terang dari sisinya. */
const batuGeo = (sisi, benih) => {
  const g = new THREE.CylinderGeometry(0.46, 0.5, 1, sisi, 1).toNonIndexed();
  const p = g.attributes.position;
  const c = [];
  for (let i = 0; i < p.count; i++) {
    const a = Math.round((Math.atan2(p.getZ(i), p.getX(i)) / 6.2832) * sisi * 2);
    const k = p.getX(i) || p.getZ(i) ? 1 + 0.16 * Math.sin(a * 2.7 + benih) : 1;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
    c.push(...(p.getY(i) > 0 ? [1.12, 1.1, 1.02] : [0.62, 0.58, 0.54]));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
};
const ANAK_GEO = (() => {
  const g = roundedBox(1, 1, 1, 0.09).toNonIndexed();
  const p = g.attributes.position;
  const c = [];
  for (let i = 0; i < p.count; i++) {
    // Tepi depan aus dan bergelombang; muka tegak lebih gelap ke bawah.
    p.setX(i, p.getX(i) * (1 + 0.05 * Math.sin(p.getZ(i) * 9 + 2)));
    const v = p.getY(i) > 0.4 ? 1.2 : 0.5 + 0.35 * (p.getY(i) + 0.5);
    c.push(v, v * 0.98, v * 0.93);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
})();
const PIJAK_GEO = batuGeo(9, 1.3);
const BATU = lampLit(new THREE.MeshStandardMaterial({ color: '#857d70', roughness: 0.95, vertexColors: true }), { warna: BATU_GLSL, kunci: 'batu' });

/** instancedMesh dari daftar { p, r, s, c }. */
function Banyak({ geometry, material, list, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    list.forEach((L, i) => {
      d.position.set(...L.p);
      if (L.q) d.quaternion.copy(L.q);
      else d.rotation.set(...(L.r ?? [0, 0, 0]));
      d.scale.set(...(L.s ?? [1, 1, 1]));
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
      if (L.c) ref.current.setColorAt(i, c.setScalar(L.c));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [list, geometry, material]) // instancedMesh dibuat ulang saat geometri atau bahannya berganti
  return <instancedMesh ref={ref} args={[geometry, material, list.length]} receiveShadow userData={SOFT} {...rest} />;
}
const UP = new THREE.Vector3(0, 1, 0);
const TIANG_GEO = new THREE.CylinderGeometry(1, 1, 1, 8);
const bentang = (a, b, r) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const l = A.distanceTo(B);
  return { p: A.clone().add(B).multiplyScalar(0.5).toArray(), q: new THREE.Quaternion().setFromUnitVectors(UP, B.sub(A).divideScalar(l)), s: [r, l, r] };
};
/** Tali kendur dari a ke b. */
const tali = (a, b, sag, r, n = 5) => {
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  return Array.from({ length: n }, (_, i) => bentang(at(i / n), at((i + 1) / n), r));
};

const LENTERA_GEO = new THREE.CylinderGeometry(0.045, 0.036, 0.09, 8);
const TUTUP_GEO = new THREE.ConeGeometry(0.075, 0.05, 8);

/** Tangga batu ke kawah, pagar tali di sisi luarnya, dan lenteranya. */
function Tangga() {
  const { anak, tiang, talis } = useMemo(() => {
    const T = TRAIL.filter((p, i) => i % 2 === 0 && !(Math.abs(p.x - DEK.x) < 0.75 && Math.abs(p.z - DEK.z) < 0.6));
    const steps = T.map((p, i) => {
      // Setebal selisih dengan anak tangga sebelumnya, supaya tidak ada celah.
      const h = 0.2 + p.y - (T[i - 1] ?? p).y;
      return { p: [p.x, p.y - h / 2, p.z], r: [0, p.yaw + Math.sin(i * 5.3) * 0.07, 0], s: [0.6 + 0.07 * Math.sin(i * 3.7), h, 0.24], c: 0.9 + 0.12 * Math.sin(i * 2.4) };
    });
    const luar = T.filter((p, i) => i % 3 === 1 && p.y > 0.2).map((p) => {
      const [x, z, sisi] = tepiJurang(p);
      return [x, p.y, z, sisi];
    });
    const posts = luar.map(([x, y, z]) => ({ p: [x, y + 0.14, z], s: [0.018, 0.46, 0.018] }));
    LENTERA_JALUR.forEach(([x, y, z]) => posts.push({ p: [x, y - 0.29, z], s: [0.016, 0.6, 0.016] }));
    const ropes = luar.slice(1).flatMap((b, i) => (b[3] !== luar[i][3] ? [] : [0.32, 0.17]).flatMap((h) => tali([luar[i][0], luar[i][1] + h, luar[i][2]], [b[0], b[1] + h, b[2]], 0.02, 0.008, 4)));
    return { anak: steps, tiang: posts, talis: ropes };
  }, []);
  return (
    <>
      <Banyak geometry={ANAK_GEO} material={BATU} list={anak} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={tiang} />
      <Banyak geometry={TIANG_GEO} material={TALI} list={talis} />
      <Lentera list={LENTERA_JALUR} />
    </>
  );
}

/** Lentera kecil bertudung di [x, y, z]. */
function Lentera({ list }) {
  const nyala = useMemo(() => list.map(([x, y, z]) => ({ p: [x, y, z] })), [list]);
  const tutup = useMemo(() => list.map(([x, y, z]) => ({ p: [x, y + 0.07, z] })), [list]);
  return (
    <>
      <Banyak geometry={LENTERA_GEO} material={BULB} list={nyala} />
      <Banyak geometry={TUTUP_GEO} material={WIRE} list={tutup} />
    </>
  );
}

/** Jalan ke sanggar: tali bambu bergantung selendang dan lampion, melintang di atas jejak kaki kecil. */
const GERBANG_SANGGAR = [[4.98, -4.12, 5.8, -4.12], [5.03, -4.86, 5.92, -4.86], [5.04, -5.62, 5.92, -5.72], [4.52, -6.1, 5.1, -6.95]];
const KAIN_GEO = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, -0.5, 0);
const KAIN_WARNA = ['#c8202f', '#e0a63a', '#d9849a', '#d9731c'];
const uKain = { value: 0 };
const KAIN = (() => {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85, emissive: '#6a2016', emissiveIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uKain;
    s.vertexShader = `uniform float uT;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float turun = -position.y;
      float f = uT * 1.7 + instanceMatrix[3].x * 6.0 + instanceMatrix[3].z * 3.0;
      transformed.z += turun * (0.10 * sin(f - turun * 2.4) + 0.03);
      transformed.x += turun * turun * 0.35 * sin(f * 0.7);`,
    );
  };
  return m;
})();
function JalanSanggar() {
  const ref = useRef(null);
  const { tiang, talis, kain, lampu } = useMemo(() => {
    const out = { tiang: [], talis: [], kain: [], lampu: [] };
    GERBANG_SANGGAR.forEach(([ax, az, bx, bz], g) => {
      for (const [x, z] of [[ax, az], [bx, bz]]) out.tiang.push({ p: [x, 0.66, z], s: [0.022, 1.34, 0.022] });
      out.talis.push(...tali([ax, 1.3, az], [bx, 1.3, bz], 0.06, 0.008, 6));
      const yaw = Math.atan2(-(bz - az), bx - ax);
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7;
        const p = [ax + (bx - ax) * t, 1.3 - 0.24 * t * (1 - t), az + (bz - az) * t];
        if (i % 3 === 1) out.lampu.push([p[0], p[1] - 0.1, p[2]]);
        else out.kain.push({ p, r: [0, yaw, 0], s: [0.1, 0.3 + 0.05 * ((i + g) % 2), 1], w: KAIN_WARNA[(i + g) % 4] });
      }
    });
    return out;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    kain.forEach((K, i) => {
      o.position.set(...K.p);
      o.rotation.set(...K.r);
      o.scale.set(...K.s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.set(K.w));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [kain]);
  useFrame(({ clock }) => {
    if (!isMotionOff()) uKain.value = clock.elapsedTime;
  });
  return (
    <>
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={tiang} />
      <Banyak geometry={TIANG_GEO} material={TALI} list={talis} />
      <Lentera list={lampu} />
      <instancedMesh ref={ref} args={[KAIN_GEO, KAIN, kain.length]} castShadow userData={{ walkIgnore: true }} raycast={() => null} />
    </>
  );
}

/** Titian bambu melengkung di atas sungai, dengan pegangan tali. */
const TITIAN_LAMPU = [[TITIAN.x - TITIAN.half, 0.58, TITIAN.z - TITIAN.w - 0.05], [TITIAN.x + TITIAN.half, 0.58, TITIAN.z + TITIAN.w + 0.05]];
function Titian() {
  const { papan, tiang, talis } = useMemo(() => {
    const { x, z, half, w } = TITIAN;
    const N = 13;
    const boards = Array.from({ length: N }, (_, i) => {
      const px = x - half + (2 * half * (i + 0.5)) / N;
      const slope = Math.atan((titianY(px + 0.02) - titianY(px - 0.02)) / 0.04);
      return { p: [px, titianY(px) - 0.014, z + 0.012 * Math.sin(i * 4.1)], r: [0, 0, slope], s: [(2 * half) / N - 0.01, 0.028, 2 * w + 0.12], c: 0.92 + 0.14 * Math.sin(i * 2.9) };
    });
    const posts = [];
    const ropes = [];
    for (const s of [-1, 1]) {
      const zs = z + s * (w + 0.05);
      const xs = [x - half, x, x + half];
      xs.forEach((px) => posts.push({ p: [px, titianY(px) + 0.1, zs], s: [0.02, 0.56, 0.02] }));
      for (let i = 0; i < 2; i++) for (const h of [0.34, 0.18]) ropes.push(...tali([xs[i], titianY(xs[i]) + h, zs], [xs[i + 1], titianY(xs[i + 1]) + h, zs], 0.03, 0.009));
      ropes.push({ ...bentang([x - half, 0.02, z + s * 0.2], [x, 0.09, z + s * 0.2], 0.03) }, { ...bentang([x, 0.09, z + s * 0.2], [x + half, 0.02, z + s * 0.2], 0.03) });
    }
    TITIAN_LAMPU.forEach(([px, y, pz]) => posts.push({ p: [px, y - 0.14, pz], s: [0.014, 0.28, 0.014] }));
    return { papan: boards, tiang: posts, talis: ropes };
  }, []);
  return (
    <>
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={papan} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={tiang} />
      <Banyak geometry={TIANG_GEO} material={TALI} list={talis} />
      <Lentera list={TITIAN_LAMPU} />
    </>
  );
}
const PAPAN_GEO = roundedBox(1, 1, 1, 0.06);
const PIJAK_LIST = PIJAK.map(([x, z, r, s], i) => ({ p: [x, -0.012, z], r: [0, r, 0], s: [0.24 * s, 0.05, 0.19 * s], c: 0.94 + 0.12 * Math.sin(i * 1.9) }));

// ------------------------------------------------------------ toko & isi

/** Mesh Blender: +z model menghadap kota, jadi diputar setengah lingkaran di bingkai pulau. */
const KACA = new WeakMap();
/** Geometri kaca dengan koordinat per jendela (sekali per model). */
function kacaOf(g, opsi) {
  if (!KACA.has(g)) KACA.set(g, geometriKaca(g, opsi));
  return KACA.get(g);
}
function P({ geo, mat, name, x = 0, y = 0, z = 0, r = 0, ...rest }) {
  if (!geo[name]) return null;
  const glow = name.startsWith('Kaca');
  return <mesh geometry={glow ? kacaOf(geo[name]) : geo[name]} material={glow ? GLOW : mat} position={[x, y, z]} rotation={[0, r + Math.PI, 0]} receiveShadow userData={glow ? SOFT : undefined} {...rest} />;
}

/** Geometri yang bagiannya dipisah supaya bisa bergerak (sekali per model). */
const PISAH = new WeakMap();
function pisah(g, benda) {
  if (!PISAH.has(g)) PISAH.set(g, pisahGeometri(g, benda));
  return PISAH.get(g);
}

/** Salinan bahan model dengan dinding tua (sekali per model). */
const TOKO_TUA = new WeakMap();
function dindingToko(asal) {
  if (!TOKO_TUA.has(asal)) {
    // Salinan dari bahan yang belum ditambal, supaya lampunya tidak terpasang dua kali.
    const m = new THREE.MeshStandardMaterial().copy(asal);
    m.userData = {};
    TOKO_TUA.set(asal, lampLit(m, { warna: TOKO_TUA_GLSL, timbul: TOKO_TIMBUL, kunci: 'toko' }));
  }
  return TOKO_TUA.get(asal);
}

function TokoJalan() {
  const baked = useBakedProps();
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  const tua = dindingToko(baked.material);
  return (
    <>
      <P geo={geo} mat={mat} name="Jalan" z={JALAN_Z} />
      {TOKO.map(([n, x]) => (
        <React.Fragment key={n}>
          {n === 'PiringanHitam' ? <TokoPiringan geo={geo} mat={mat} tua={tua} x={x} /> : <P geo={geo} mat={tua} name={n} x={x} z={TOKO_Z} />}
          <P geo={geo} mat={mat} name={`Kaca${n}`} x={x} z={TOKO_Z} />
        </React.Fragment>
      ))}
      <Mural />
    </>
  );
}
function TokoPiringan({ geo, mat, tua, x }) {
  const { sisa, potong } = pisah(geo.PiringanHitam, PIRINGAN);
  return (
    <group position={[x, 0, TOKO_Z]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={sisa} material={tua} receiveShadow />
      {PIRINGAN.map((b) => (
        <Reaksi key={b.id} id="piringan" gerak="piringan" pos={b.poros} userData={SOFT}>
          <mesh geometry={potong[b.id]} material={mat} userData={SOFT} />
        </Reaksi>
      ))}
    </group>
  );
}
function MejaKopi({ geo, mat, x, z, i }) {
  const { sisa, potong } = pisah(geo.MejaKopi, PAYUNG);
  return (
    <group position={[x, 0, z]} rotation={[0, x + Math.PI, 0]}>
      <mesh geometry={sisa} material={mat} receiveShadow />
      <Reaksi id={`payung-${i}`} gerak="payung" pos={PAYUNG[0].poros} userData={SOFT}>
        <mesh geometry={potong.payung} material={mat} receiveShadow userData={{ walkIgnore: true }} />
      </Reaksi>
    </group>
  );
}

/** Tempat terkenal: Gedung Sate, bola batu, Jalan Braga, pohon gundul Kawah Putih. */
const GUNDUL_LIST = GUNDUL.map(([x, z, r, s]) => ({ p: [x, bandungH(x, z), z], r: [0, r, 0], s: [s, s, s] }));
const BOLA_LIST = BOLA_BATU.map(([x, z], i) => ({ p: [x, 0.03, z], r: [0, i * 1.7, 0] }));
// Kaca jembatan: gelap di siang hari, menyala malam hari.
/** Jalan melingkar, kolam, halte, dan dua motor di depan Gedung Sate. */
function Lapang({ lite }) {
  const baked = useBakedProps();
  const play = usePlay();
  const jam = useTownHour();
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  const p = { geo, mat };
  const main = !lite && jam >= 7 && jam < 19.5; // seperti jam anak-anaknya
  return (
    <>
      <P {...p} name="Lapang" x={LAPANGAN.x} z={LAPANGAN.z} r={Math.PI} />
      <P {...p} name="AirMancur" x={LAPANGAN.x} z={LAPANGAN.z} castShadow />
      <P {...p} name="Halte" x={HALTE_BUS.x} z={HALTE_BUS.z} r={-HALTE - Math.PI / 2 + Math.PI} castShadow />
      <Kendaraan i={0} geometry={geo.AngkotBiru} dalam={geo.AngkotDalam} material={mat} moncong={0.72} lebar={0.9} badan={0.5} play={play} />
      <P {...p} name="Piknik" x={PIKNIK.x} z={PIKNIK.z} r={PIKNIK.r} castShadow />
      {main && <BolaLempar a={ANAK_BOLA[0]} b={ANAK_BOLA[1]} y0={0.02} />}
      <Kendaraan i={1} geometry={geo.MotorA} material={mat} moncong={0.3} lebar={0.5} badan={0.26} />
      <Kendaraan i={2} geometry={geo.MotorB} material={mat} moncong={0.3} lebar={0.5} badan={0.26} />
      <MainanSate play={play} lite={lite} />
    </>
  );
}

const KACA_GELAP = new THREE.MeshStandardMaterial({ color: '#26333a', roughness: 0.18, metalness: 0.1, emissive: '#ffb65c', emissiveIntensity: 0 });
function Ikon() {
  const baked = useBakedProps();
  return baked ? <IsiIkon geo={baked.geo} asal={baked.material} /> : null;
}
function IsiIkon({ geo, asal }) {
  // Dinding bernat panel dan bernoda hujan: salinan material dengan tambahan shader.
  const tua = useMemo(() => {
    const buat = (kunci, warna) => {
      const m = asal.clone();
      m.userData = {};
      return lampLit(m, { warna, kunci });
    };
    return { jpo: buat('jpo', DINDING_JPO_GLSL), sate: buat('sate', DINDING_SATE_GLSL) };
  }, [asal]);
  useEffect(() => () => Object.values(tua).forEach((m) => m.dispose()), [tua]);
  useFrame(() => {
    KACA_GELAP.emissiveIntensity = 1.1 * uNight.value;
  });
  const mat = lampLit(asal);
  const p = { geo, mat };
  return (
    <>
      <P {...p} mat={tua.sate} name="GedungSate" x={SATE.x} z={SATE.z} r={Math.PI / 2} />
      <P {...p} name="KacaGedungSate" x={SATE.x} z={SATE.z} r={Math.PI / 2} />
      <P {...p} mat={tua.jpo} name="JembatanAA" x={JPO.x} z={JPO.z} castShadow />
      <P {...p} name="KacaJembatanAA" x={JPO.x} z={JPO.z} material={KACA_GELAP} />
      <Pesan />
      <Banyak geometry={geo.BolaBatu} material={mat} list={BOLA_LIST} userData={undefined} castShadow />
      {['GundulA', 'GundulB'].map((n, k) => (
        <Banyak key={n} geometry={geo[n]} material={mat} list={GUNDUL_LIST.filter((_, i) => i % 2 === k)} />
      ))}
      {PAPAN_BRAGA.map(([x, z]) => (
        <P key={x} {...p} name="PapanBraga" x={x} z={z} r={Math.PI / 2} />
      ))}
      {LUKISAN_BRAGA.map(([x, z]) => (
        <P key={x} {...p} name="KudaLukis" x={x} z={z} />
      ))}
      <Lukisan />
    </>
  );
}

// Tangga nada delapan angklung (C5–C6).
const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
const HIT_GEO = new THREE.BoxGeometry(0.2, 0.72, 0.1);
const HINT_ANGKLUNG = { walkHint: 'Bunyikan angklung', walkIgnore: true, noCast: true };
const HINT_ANGKOT = { walkHint: 'Klakson angkot' };

function usePlay() {
  const camera = useThree((s) => s.camera);
  return useMemo(() => {
    const pos = new THREE.Vector3();
    return (name, x, y, z, note) => {
      const p = bandungToWorld(x, z);
      const s = trainSfxSpace(camera, pos.set(p.x, y, p.z), 12);
      playTrainSfx(name, s.level, s.pan, note);
    };
  }, [camera]);
}

function Angklung({ geo, mat, play }) {
  const refs = useRef([]);
  const hit = useRef(NOTES.map(() => -10));
  const now = useRef(0);
  const ring = useMemo(
    () => (i) => {
      hit.current[i] = now.current;
      play('angklung', PAVILION.x, 1.1, PAVILION.z, NOTES[i]);
    },
    [play],
  );
  useEffect(() => {
    let timers = [];
    const on = (e) => {
      if (e.detail !== 'angklung') return;
      timers.forEach(clearTimeout);
      timers = NOTES.map((_, i) => setTimeout(() => ring(i), i * 260));
    };
    window.addEventListener('arme:bandung', on);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('arme:bandung', on);
    };
  }, [ring]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    now.current = t;
    const calm = isMotionOff();
    refs.current.forEach((g, i) => {
      if (!g) return;
      const a = t - hit.current[i];
      const shake = a < 1.1 ? Math.sin(a * 42) * 0.13 * Math.sin((Math.PI * a) / 1.1) : 0;
      g.rotation.z = calm ? 0 : shake + Math.sin(t * 0.9 + i * 0.8) * 0.012;
    });
  });
  return (
    <group position={[PAVILION.x, 0, PAVILION.z]} rotation={[0, PAVILION.r + Math.PI, 0]}>
      {NOTES.map((_, i) => (
        <group
          key={i}
          ref={(g) => (refs.current[i] = g)}
          position={[-0.74 + i * 0.205, 1.18, -0.1]}
          userData={HINT_ANGKLUNG}
          onClick={(e) => {
            e.stopPropagation();
            ring(i);
          }}
        >
          <mesh geometry={geo[`Angklung${i}`]} material={mat} userData={SOFT} />
          {/* Bidang sentuh: tabung bambunya terlalu tipis untuk jari. */}
          <mesh geometry={HIT_GEO} position={[0, -0.36, 0]} visible={false} userData={SOFT} />
        </group>
      ))}
    </group>
  );
}

// Papan foto: enam foto dalam satu tekstur (3 × 2), dua baris bergantian.
const FOTO_GEO = (() => {
  const g = new THREE.BufferGeometry();
  const pos = [];
  const uv = [];
  const ix = [];
  [-0.46, 0, 0.46].forEach((x, i) => {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(x + sx * 0.2, 0.7 + sy * 0.26, 0.0365);
      uv.push((i + (sx + 1) / 2) / 3, (sy + 1) / 4);
    }
    ix.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
})();
const FOTO_EVERY = 9;
function Foto() {
  const map = useLoader(THREE.TextureLoader, modelUrl('pulau-bandung-foto', 'webp'));
  const mat = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.offset.y = 0.5;
    map.needsUpdate = true;
    return lampLit(new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
  }, [map]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ clock }) => {
    map.offset.y = Math.floor(clock.elapsedTime / FOTO_EVERY) % 2 ? 0 : 0.5;
  });
  return <mesh geometry={FOTO_GEO} material={mat} position={[PAPAN.x, 0, PAPAN.z]} rotation={[0, Math.PI, 0]} userData={SOFT} />;
}

function Isi({ onReady }) {
  const baked = useBakedProps();
  const play = usePlay();
  const has = !!baked;
  useEffect(() => {
    if (has) onReady(true);
  }, [has, onReady]);
  useEffect(() => () => onReady(false), [onReady]);
  useEffect(() => {
    const on = (e) => {
      if (e.detail === 'angkot') play('klakson', ANGKOT.x, 0.6, ANGKOT.z);
    };
    window.addEventListener('arme:bandung', on);
    return () => window.removeEventListener('arme:bandung', on);
  }, [play]);
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  const p = { geo, mat };
  return (
    <>
      <Reaksi id="angkot" gerak="mentul" pos={[ANGKOT.x, 0.03, ANGKOT.z]}>
        <P {...p} name="Angkot" userData={HINT_ANGKOT} />
      </Reaksi>
      <Reaksi id="gerobak" gerak="goyang" pos={[GEROBAK.x, 0, GEROBAK.z]} r={GEROBAK.r}>
        <P {...p} name="Gerobak" />
      </Reaksi>
      <P {...p} name="Paviliun" x={PAVILION.x} z={PAVILION.z} r={PAVILION.r} />
      <Angklung {...p} play={play} />
      <P {...p} name="Saung" x={SAUNG.x} y={SAUNG.y} z={SAUNG.z} />
      <P {...p} geo={{ Dek: pisah(geo.Dek, PAGAR_KAWAH).sisa }} name="Dek" x={DEK.x} y={DEK.y} z={DEK.z} />
      {/* sambungan palang di bekas tiang yang tidak digambar */}
      <group position={[DEK.x, DEK.y, DEK.z]} rotation={[0, Math.PI, 0]}>
        {[0.46, 0.15].map((y) => (
          <mesh key={y} geometry={PAPAN_GEO} material={PALANG} position={[0, y, -0.46]} scale={[0.07, 0.034, 0.038]} userData={SOFT} />
        ))}
      </group>
      <P {...p} name="Papan" x={PAPAN.x} z={PAPAN.z} />
      {LAMPU_TAMAN.map(([x, z]) => (
        <React.Fragment key={x + z}>
          <P {...p} name="LampuJalan" x={x} z={z} />
          <P {...p} name="KacaLampu" x={x} z={z} />
        </React.Fragment>
      ))}
      {LAMPU_X.map((x) => (
        <React.Fragment key={x}>
          <P {...p} name="LampuJalan" x={x} z={LAMPU_Z} />
          <P {...p} name="KacaLampu" x={x} z={LAMPU_Z} />
        </React.Fragment>
      ))}
      {MEJA_KOPI.map(([x, z], i) => (
        <MejaKopi key={x} {...p} x={x} z={z} i={i} />
      ))}
      {[2.2, 4.3].map((x) => (
        <P key={x} {...p} name="Bangku" x={x} z={-3.9} />
      ))}
      <P {...p} name="Bangku" x={-5.35} z={-5.55} r={-Math.PI / 2 - 0.25} />
      {POT_JALAN.map((x, i) => (
        <Reaksi key={x} id={`pot-${i}`} gerak="angguk" pos={[x, 0, -1.82]} r={x * 3}>
          <P {...p} name="Pot" />
        </Reaksi>
      ))}
      <LampuGantung />
      <ModelBoundary name="pulau-bandung-foto" fallback={null}>
        <Suspense fallback={null}>
          <Foto />
        </Suspense>
      </ModelBoundary>
    </>
  );
}

// ------------------------------------------------------------ stasiun & panggung tari

const ST = STATIONS.find((S) => S.id === 'bandung');
const HINT_TARI = { walkHint: 'Mainkan kendang' };

function Stasiun({ night }) {
  const baked = useBakedProps();
  const play = usePlay();
  const beat = useRef(-1);
  const main = useMemo(() => {
    let timers = [];
    const stop = () => timers.forEach(clearTimeout);
    const start = () => {
      stop();
      beat.current = 1;
      timers = KENDANG.map(([at, hit]) => setTimeout(() => play(hit === 'gong' ? 'gong' : 'kendang', TARI.x, 0.5, TARI.z, hit), at * 1000));
    };
    return { start, stop };
  }, [play]);
  useEffect(() => {
    const on = (e) => {
      if (e.detail === 'tari') main.start();
    };
    window.addEventListener('arme:bandung', on);
    return () => {
      main.stop();
      window.removeEventListener('arme:bandung', on);
    };
  }, [main]);
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  return (
    <>
      <group position={[ST.x, 0, ST.z]} rotation={[0, ST.rotY, 0]}>
        <mesh geometry={geo.StasiunBandung} material={dindingToko(baked.material)} receiveShadow />
        <mesh geometry={kacaOf(geo.KacaStasiun, { stasiun: true })} material={GLOW} userData={SOFT} />
        <Poster />
        {[-1.05, 0, 1.05].map((x) => (
          <mesh key={x} geometry={BULB_GEO} material={BULB} position={[x, 1.13, 0.08]} userData={SOFT} />
        ))}
      </group>
      <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]}>
        <P geo={geo} mat={mat} name="PapanSalam" x={GAPURA.x} z={GAPURA.z} />
        <P
          geo={geo}
          mat={mat}
          name="PanggungTari"
          x={TARI.x}
          z={TARI.z}
          userData={HINT_TARI}
          onClick={(e) => {
            e.stopPropagation();
            main.start();
          }}
        />
        <Selendang beat={beat} night={night} />
      </group>
    </>
  );
}

/** Kabel lampu dari tiang ke tiang dan ke muka toko: satu geometri kabel, satu instanced bohlam. */
const STRINGS = (() => {
  const wire = [];
  const bulbs = [];
  const run = (a, b, sag) => {
    let p0 = null;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.y -= sag * 4 * t * (1 - t);
      if (i % 2) bulbs.push([p.x, p.y - 0.04, p.z]);
      if (p0) wire.push([p0, p]);
      p0 = p;
    }
  };
  const shopX = [-3.35, -1.5, 0.3, 1.6, 3.5, 3.75];
  LAMPU_X.forEach((x, i) => {
    const a = new THREE.Vector3(x, 1.4, LAMPU_Z);
    run(a, new THREE.Vector3(shopX[i], 1.98, -1.72), 0.2);
    if (i < LAMPU_X.length - 1) run(a, new THREE.Vector3(LAMPU_X[i + 1], 1.4, LAMPU_Z), 0.14);
  });
  return { wire, bulbs };
})();
const BULB_GEO = new THREE.SphereGeometry(0.032, 8, 6);
const WIRE_GEO = new THREE.CylinderGeometry(0.006, 0.006, 1, 4, 1, true);
function LampuGantung() {
  const wires = useRef(null);
  const bulbs = useRef(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3();
    const mid = new THREE.Vector3();
    STRINGS.wire.forEach(([a, b], i) => {
      v.subVectors(b, a);
      const l = v.length();
      q.setFromUnitVectors(up, v.divideScalar(l));
      wires.current.setMatrixAt(i, m.compose(mid.addVectors(a, b).multiplyScalar(0.5), q, v.set(1, l, 1)));
    });
    STRINGS.bulbs.forEach(([x, y, z], i) => bulbs.current.setMatrixAt(i, m.makeTranslation(x, y, z)));
    for (const o of [wires.current, bulbs.current]) {
      o.instanceMatrix.needsUpdate = true;
      o.computeBoundingSphere();
    }
  }, []);
  return (
    <group userData={SOFT}>
      <instancedMesh ref={wires} args={[WIRE_GEO, WIRE, STRINGS.wire.length]} userData={SOFT} />
      <instancedMesh ref={bulbs} args={[BULB_GEO, BULB, STRINGS.bulbs.length]} userData={SOFT} />
    </group>
  );
}

function Jembatan() {
  const baked = useBakedProps();
  if (!baked) return null;
  return <mesh geometry={baked.geo.Jembatan} material={lampLit(baked.material)} position={[BRIDGE.a.x, 0, BRIDGE.a.z]} rotation={[0, BRIDGE.rotY, 0]} receiveShadow />;
}

// ------------------------------------------------------------ pulau

/** Kamera di dekat pulau? Rumput, bunga, dan bayangan hanya saat dekat. */
const CLOSE = { in: 17, out: 20 };
function useClose(group) {
  const [close, setClose] = useState(false);
  const st = useRef({ t: 0, on: false });
  useFrame(({ camera }, dt) => {
    const s = st.current;
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.5;
    const d = Math.hypot(camera.position.x - BANDUNG.x, camera.position.z - BANDUNG.z);
    const on = d < (s.on ? CLOSE.out : CLOSE.in);
    if (on !== s.on) {
      s.on = on;
      setClose(on);
    }
    // Dari jauh pulau ini tidak ikut peta bayangan (RoomShadows memaskan kamera
    // bayangan ke semua pemberi bayangan; kota akan kehilangan ketajamannya).
    group.current?.traverse((o) => {
      if (!o.isMesh || o.userData.walkIgnore) return;
      if (!on) o.castShadow = false;
      if (!!o.userData.noShadow === on) o.userData = { ...o.userData, noShadow: !on };
    });
  });
  return close;
}

function Koleksi({ lite }) {
  const play = usePlay();
  return (
    <>
      <KoleksiBandung play={play} />
      <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]}>
        <KisahBandung play={play} lite={lite} />
      </group>
    </>
  );
}

export default function PulauBandung(props) {
  const { lite = false } = props;
  const Model = props.Model; // pemuat model milik Linimasa (LOD, versi HP)
  const load = useSyncExternalStore(subscribeIslandLoad, getIslandLoad);
  const group = useRef(null);
  const close = useClose(group);
  const [land, setLand] = useState(false);
  const [isi, setIsi] = useState(false);
  const night = nightOf(useTownHour());
  useEffect(() => {
    setBandungReady(land && isi);
    return () => setBandungReady(false);
  }, [land, isi]);
  useEffect(() => {
    uNight.value = night;
    GLOW.emissiveIntensity = 0.38 + 0.62 * night;
    FALL.uniforms.uLight.value = 1 - 0.55 * night;
  }, [night]);
  // Didekati sebelum giliran latarnya: tanah ikut dimuat bersama isinya.
  const far = load.has('bandung-jauh') || load.has('bandung');
  return (
    <group ref={group} name="pulau-bandung" userData={{ noBatch: true }}>
      <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]}>
        {far && (
          <ModelBoundary name="pulau-bandung-tanah" fallback={null}>
            <Suspense fallback={null}>
              <Tanah onReady={setLand} />
            </Suspense>
          </ModelBoundary>
        )}
        {land && (
          <>
            <Air night={night} />
            <Ballast rail={RAIL} />
            {close && <Hidup night={night} lite={lite} />}
            <Model name="pulau-bandung-alam" lod="bandung">
              <Tanaman lite={lite} close={close} />
            </Model>
          </>
        )}
        {land && load.has('bandung') && (
          <>
            <Tangga />
            <Titian />
            <JalanSanggar />
            <Banyak geometry={PIJAK_GEO} material={BATU} list={PIJAK_LIST} />
          </>
        )}
        <Model name="pulau-bandung-toko" island="bandung">
          <TokoJalan />
        </Model>
        <Model name="pulau-bandung-ikon" island="bandung">
          <Ikon />
        </Model>
        <Model name="pulau-bandung-lapang" island="bandung">
          <Lapang lite={lite} />
        </Model>
      </group>
      <Model name="pulau-bandung-stasiun" island="bandung">
        <Stasiun night={night} />
      </Model>
      <Model name="pulau-bandung-isi" island="bandung">
        <Jembatan />
        <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]}>
          <Isi onReady={setIsi} />
        </group>
      </Model>
      {land && isi && <Koleksi lite={lite} />}
      {land && isi && <WargaBandung lite={lite} close={close} />}
    </group>
  );
}
