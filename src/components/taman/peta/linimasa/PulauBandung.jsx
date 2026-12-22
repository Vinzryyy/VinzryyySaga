/**
 * Pulau Bandung (scripts/blender/pulau_bandung.py; letak di bandung.js).
 *
 * Dua tahap muat (islandLoad.js): tanah, pohon, dan air menyusul di latar;
 * toko, angkot, paviliun, jembatan baru dimuat saat didekati. Batas berdiri
 * menyala setelah tanah dan jembatannya benar-benar ada.
 *
 * Malam: kaca toko dan lampu jalan menyala, dan cahayanya jatuh ke benda di
 * sekitarnya lewat tambahan kecil di shader material pulau ini saja (tanpa
 * PointLight, supaya material seluruh kota tidak ikut menghitungnya).
 */
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useBakedProps } from '../../kit/BakedProps';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { ModelBoundary, modelUrl, useBakedGeometry } from '../BakedModel';
import { nightOf, useTownHour } from '../dayClock';
import { getIslandLoad, subscribeIslandLoad } from './islandLoad';
import {
  ANGKOT,
  BANDUNG,
  BRIDGE,
  CRATER,
  DEK,
  FALL_X,
  GEROBAK,
  JALAN_Z,
  GAPURA,
  LAMPU_X,
  LAMPU_Z,
  PAPAN,
  PAVILION,
  REL_Z,
  SAUNG,
  TARI,
  TOKO,
  TOKO_Z,
  TRAIL,
  bandungInset,
  bandungPlants,
  bandungToWorld,
  riverX,
  setBandungReady,
} from './bandung';
import { RAIL, STATIONS } from './layout';
import { Ballast, Hidup, Selendang } from './bandungHidup';

const SOFT = { walkIgnore: true, noCast: true };

// ------------------------------------------------------------ cahaya malam

const uNight = { value: 0 };
const LIGHTS = [
  ...LAMPU_X.map((x) => [x, 1.36, LAMPU_Z, 1]),
  ...TOKO.map(([, x]) => [x, 0.72, TOKO_Z - 0.95, 0.8]),
  [PAVILION.x, 1.25, PAVILION.z, 0.9],
  [TARI.x, 0.95, TARI.z, 1],
  [TARI.x, 1.0, REL_Z + 1.25, 1],
].map(([x, y, z, k]) => {
  const p = bandungToWorld(x, z);
  return new THREE.Vector4(p.x, y, p.z, k);
});
const N = LIGHTS.length;

/** Tambahkan cahaya lampu pulau ke material standar (sekali per material). */
function lampLit(material, { doubleSide = false } = {}) {
  if (material.userData.bandung) return material;
  material.userData.bandung = true;
  if (doubleSide) material.side = THREE.DoubleSide;
  material.onBeforeCompile = (s) => {
    s.uniforms.uLampNight = uNight;
    s.uniforms.uLamps = { value: LIGHTS };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLampPos;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 lampP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lampP = instanceMatrix * lampP;
      #endif
      vLampPos = (modelMatrix * lampP).xyz;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLampPos;\nuniform float uLampNight;\nuniform vec4 uLamps[${N}];`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uLampNight > 0.01) {
          vec3 lampN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float lampSum = 0.0;
          for (int i = 0; i < ${N}; i++) {
            vec3 d = uLamps[i].xyz - vLampPos;
            float r2 = dot(d, d);
            float fall = max(0.0, 1.0 - r2 / 7.0);
            lampSum += uLamps[i].w * fall * fall / (0.35 + r2) * (0.3 + 0.7 * max(0.0, dot(lampN, d) / sqrt(r2 + 0.0001)));
          }
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.36) * lampSum * 0.75 * uLampNight;
        }`,
      );
  };
  material.customProgramCacheKey = () => 'bandung-lamp';
  material.needsUpdate = true;
  return material;
}

const GLOW = new THREE.MeshStandardMaterial({ color: '#ffd99a', emissive: '#ffb65c', emissiveIntensity: 0.38, roughness: 0.4 });
const BULB = new THREE.MeshStandardMaterial({ color: '#ffe3a0', emissive: '#ffc766', emissiveIntensity: 2.2 });
const WIRE = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.85 });
const POND = new THREE.MeshStandardMaterial({ color: '#6fc3cf', roughness: 0.18, emissive: '#6fc3cf', emissiveIntensity: 0.12 });
const LAKE = new THREE.MeshStandardMaterial({ color: '#5fd0cf', roughness: 0.18, emissive: '#5fd0cf', emissiveIntensity: 0.28 });
const STONE = lampLit(new THREE.MeshStandardMaterial({ color: '#7d7568', roughness: 0.95 }));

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
  const pts = [];
  for (let z = 1.2; bandungInset(FALL_X, z) > -0.08; z -= 0.2) pts.push([riverX(z), -0.1, z]);
  return ribbon(pts, 0.6);
})();
// Ujung sungai: terjun kecil dari tepi pulau ke laut.
const MUARA_GEO = (() => {
  let z = -8;
  while (bandungInset(riverX(z), z) > 0.02) z -= 0.02;
  return ribbon([[0.3, -0.1], [0.05, -0.1, 1], [-0.12, -0.14, 1], [-0.27, -0.4, 1.05], [-0.36, -0.9, 1.15], [-0.42, -1.78, 1.3]].map(([dz, y, k]) => [riverX(z), y, z + dz, k]), 0.56);
})();
const POOL_GEO = new THREE.CircleGeometry(0.62, 36).rotateX(-Math.PI / 2);
const BIBIR_GEO = new THREE.BoxGeometry(0.95, 0.13, 0.12);
const LAKE_GEO = new THREE.CircleGeometry(1.42, 48).rotateX(-Math.PI / 2).scale(1, 1, 0.9);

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
const MISTS = [[-3, 2.2, 2.4, 3.8, 0.4], [2.9, 2.5, 2.9, 3.6, 0.3], [FALL_X, 0.15, 1.3, 1.6, 0.75], [FALL_X, 0.4, 1.45, 1.1, 0.6], [-4, 1.3, 2.2, 2.8, 0.35], [-0.3, 3.75, 4.6, 2.6, 0.4]];

function Air({ night }) {
  const mist = useRef([]);
  useFrame(({ clock }) => {
    if (isMotionOff()) return;
    const t = clock.elapsedTime;
    FALL.uniforms.uTime.value = t;
    mist.current.forEach((m, i) => {
      if (m) m.position.x = MISTS[i][0] + Math.sin(t * 0.13 + i * 1.9) * (i === 2 || i === 3 ? 0.05 : 0.35);
    });
  });
  return (
    <group userData={SOFT}>
      <mesh geometry={FALL_GEO} material={FALL} userData={SOFT} />
      <mesh geometry={RIVER_GEO} material={POND} userData={SOFT} />
      <mesh geometry={MUARA_GEO} material={FALL} userData={SOFT} />
      {/* bibir gorong-gorong di bawah rel */}
      {[-1, 1].map((k) => (
        <mesh key={k} geometry={BIBIR_GEO} material={STONE} position={[riverX(REL_Z + k * 0.86), 0, REL_Z + k * 0.86]} userData={SOFT} />
      ))}
      <mesh geometry={POOL_GEO} material={POND} position={[FALL_X, -0.098, 1.35]} userData={SOFT} />
      <mesh geometry={LAKE_GEO} material={LAKE} position={[CRATER.x, CRATER.y, CRATER.z]} userData={SOFT} />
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
  const mat = useMemo(() => lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), []);
  useEffect(() => {
    onReady(true);
    return () => {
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

function Tanaman({ lite, close }) {
  const baked = useBakedProps();
  const plants = useMemo(() => bandungPlants(lite), [lite]);
  if (!baked) return null;
  lampLit(baked.material, { doubleSide: true });
  return Object.entries(plants).map(([name, list]) =>
    baked.geo[name] && (close || FAR_TOO.has(name)) ? (
      <Instances key={name} geometry={baked.geo[name]} material={baked.material} list={list} solid={SOLID.has(name)} />
    ) : null,
  );
}

/** Tangga batu ke kawah: satu balok batu per ±0,16 langkah. */
function Tangga() {
  const ref = useRef(null);
  const steps = useMemo(() => TRAIL.filter((p, i) => i % 2 === 0 && !(Math.abs(p.x - DEK.x) < 0.62 && Math.abs(p.z - DEK.z) < 0.75)), []);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    steps.forEach((p, i) => {
      // Setebal selisih dengan anak tangga sebelumnya, supaya tidak ada celah.
      const h = 0.2 + p.y - (steps[i - 1] ?? p).y;
      d.position.set(p.x, p.y - h / 2, p.z);
      d.rotation.set(0, p.yaw + Math.sin(i * 5.3) * 0.05, 0);
      d.scale.set(0.58 + 0.05 * Math.sin(i * 3.7), h, 0.22);
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
      ref.current.setColorAt(i, c.setScalar(0.86 + 0.14 * Math.sin(i * 2.4)));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [steps]);
  return (
    <instancedMesh ref={ref} args={[undefined, STONE, steps.length]} receiveShadow userData={SOFT}>
      <boxGeometry />
    </instancedMesh>
  );
}

// ------------------------------------------------------------ toko & isi

/** Mesh Blender: +z model menghadap kota, jadi diputar setengah lingkaran di bingkai pulau. */
function P({ geo, mat, name, x = 0, y = 0, z = 0, r = 0, ...rest }) {
  if (!geo[name]) return null;
  const glow = name.startsWith('Kaca');
  return <mesh geometry={geo[name]} material={glow ? GLOW : mat} position={[x, y, z]} rotation={[0, r + Math.PI, 0]} receiveShadow userData={glow ? SOFT : undefined} {...rest} />;
}

function TokoJalan() {
  const baked = useBakedProps();
  if (!baked) return null;
  const { geo } = baked;
  const mat = lampLit(baked.material);
  return (
    <>
      <P geo={geo} mat={mat} name="Jalan" z={JALAN_Z} />
      {TOKO.map(([n, x]) => (
        <React.Fragment key={n}>
          <P geo={geo} mat={mat} name={n} x={x} z={TOKO_Z} />
          <P geo={geo} mat={mat} name={`Kaca${n}`} x={x} z={TOKO_Z} />
        </React.Fragment>
      ))}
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
      <P
        {...p}
        name="Angkot"
        x={ANGKOT.x}
        y={0.03}
        z={ANGKOT.z}
        userData={HINT_ANGKOT}
        onClick={(e) => {
          e.stopPropagation();
          play('klakson', ANGKOT.x, 0.6, ANGKOT.z);
        }}
      />
      <P {...p} name="Gerobak" x={GEROBAK.x} z={GEROBAK.z} r={GEROBAK.r} />
      <P {...p} name="Paviliun" x={PAVILION.x} z={PAVILION.z} r={PAVILION.r} />
      <Angklung {...p} play={play} />
      <P {...p} name="Saung" x={SAUNG.x} y={SAUNG.y} z={SAUNG.z} />
      <P {...p} name="Dek" x={DEK.x} y={DEK.y} z={DEK.z} r={-Math.PI / 2} />
      <P {...p} name="Papan" x={PAPAN.x} z={PAPAN.z} />
      {LAMPU_X.map((x) => (
        <React.Fragment key={x}>
          <P {...p} name="LampuJalan" x={x} z={LAMPU_Z} />
          <P {...p} name="KacaLampu" x={x} z={LAMPU_Z} />
        </React.Fragment>
      ))}
      {[-5.15, -1.2].map((x) => (
        <P key={x} {...p} name="MejaKopi" x={x} z={-4.15} r={x} />
      ))}
      {[2.2, 4.3].map((x) => (
        <P key={x} {...p} name="Bangku" x={x} z={-3.9} />
      ))}
      <P {...p} name="Bangku" x={-5.35} z={-5.55} r={-Math.PI / 2 - 0.25} />
      {[-3.0, -1.27, 0.1, 1.9].map((x) => (
        <P key={x} {...p} name="Pot" x={x} z={-1.82} r={x * 3} />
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
// Pukulan kendang [detik, bunyi]: pola sendiri, delapan ketuk lalu gong.
const KENDANG = [
  [0, 'dang'], [0.28, 'pak'], [0.42, 'pak'], [0.56, 'dut'], [0.84, 'dang'], [0.98, 'pak'], [1.12, 'dut'],
  [1.4, 'dang'], [1.54, 'dang'], [1.68, 'pak'], [1.96, 'dut'], [2.1, 'pak'], [2.24, 'dang'], [2.52, 'pak'], [2.66, 'pak'], [2.8, 'dut'],
  [3.08, 'dang'], [3.22, 'pak'], [3.36, 'dang'], [3.5, 'pak'], [3.64, 'dut'], [3.92, 'gong'],
];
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
        <mesh geometry={geo.StasiunBandung} material={mat} receiveShadow />
        <mesh geometry={geo.KacaStasiun} material={GLOW} userData={SOFT} />
        {[-1.05, 0, 1.05].map((x) => (
          <mesh key={x} geometry={BULB_GEO} material={BULB} position={[x, 1.13, 0.08]} userData={SOFT} />
        ))}
      </group>
      <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]}>
        <P geo={geo} mat={mat} name="PapanSalam" x={GAPURA.x} z={GAPURA.z} r={Math.PI / 2} />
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
  const shopX = [-4.65, -3.35, -1.5, 0.3, 1.6, 3.5, 3.75];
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
    POND.emissiveIntensity = 0.12 - 0.08 * night;
    LAKE.emissiveIntensity = 0.28 - 0.16 * night;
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
        {land && load.has('bandung') && <Tangga />}
        <Model name="pulau-bandung-toko" island="bandung">
          <TokoJalan />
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
    </group>
  );
}
