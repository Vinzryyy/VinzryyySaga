/**
 * Pemuat umum untuk model Blender ArmeniacaTown (scripts/blender/*.py):
 * `public/models/<name>.glb` + tekstur bake terpisah `<name>.webp`.
 *
 * Sama seperti MenaraJamModel/ArsipModel: CSP melarang wasm dan fetch
 * blob:, jadi GLB tanpa gambar tertanam, atribut terkuantisasi dikembalikan
 * ke Float32 (grid tabrakan mode jalan dan raycast membaca posisi biasa),
 * dan geometri dipanggang ke ruang lokal model.
 */
import { Component, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toFloat } from './MenaraJamModel';

const BASE = import.meta.env.BASE_URL || '/';
export const modelUrl = (name, ext) => `${BASE}models/${name}.${ext}`;

const prepared = new WeakMap();
/** { [meshName]: BufferGeometry Float32 } di ruang lokal model. */
function prepareGeometries(gltf) {
  let out = prepared.get(gltf);
  if (out) return out;
  out = {};
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.geometry;
    const g = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(src.attributes)) g.setAttribute(name, toFloat(attr));
    if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array.slice(), 1));
    g.applyMatrix4(o.matrixWorld);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    out[o.name] = g;
  });
  prepared.set(gltf, out);
  return out;
}

/** Muat `<name>.glb` saja (mis. mesh berwarna per verteks); kembalikan { [mesh]: geometri }. Suspends. */
export function useBakedGeometry(name) {
  const gltf = useLoader(GLTFLoader, modelUrl(name, 'glb'));
  return useMemo(() => prepareGeometries(gltf), [gltf]);
}

/**
 * Muat `<name>.glb` + `<tex>.webp` (tex bawaan = name; mis. `<name>-m` untuk
 * tekstur setengah resolusi di HP); kembalikan { geo, map }. Suspends.
 */
export function useBakedModel(name, tex = name) {
  const gltf = useLoader(GLTFLoader, modelUrl(name, 'glb'));
  const map = useLoader(THREE.TextureLoader, modelUrl(tex, 'webp'));
  const geo = useMemo(() => prepareGeometries(gltf), [gltf]);
  useMemo(() => {
    map.flipY = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
  }, [map]);
  return { geo, map };
}

/**
 * Tekstur relief `<name>-n.webp` (normal map ruang tangen dari bake Blender,
 * scripts/blender/prop_kit.py). Mesh GLB tanpa atribut tangen: three memakai
 * tangen turunan layar, dan karena UV glTF dibalik, sumbu hijau dibalik
 * (seperti GLTFLoader). Pakai: normalMap={n} normalScale={[s, -s]}. Suspends.
 */
export function useBakedNormal(name) {
  const tex = useLoader(THREE.TextureLoader, modelUrl(`${name}-n`, 'webp'));
  useMemo(() => prepNormal(tex), [tex]);
  return tex;
}

const normalReady = new WeakSet();
/** Siapkan tekstur relief sekali (lihat useBakedNormal); kembalikan teksturnya. */
export function prepNormal(tex) {
  if (normalReady.has(tex)) return tex;
  normalReady.add(tex);
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Kalau model gagal dimuat, tampilkan `fallback` (versi JSX lama). */
export class ModelBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.warn(`[${this.props.name || 'model'}] gagal dimuat, pakai versi lama:`, error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Cangkang ruangan dengan cahaya terpanggang (Cycles), ditampilkan unlit:
 * lampu real-time halaman tetap menyinari benda di dalam ruangan tanpa
 * menerangi cangkang dua kali. `brightness` menyamakan kecerahan dengan
 * benda yang disinari (tiap halaman punya eksposur/kabut berbeda).
 * Dev: ?shell=0.5 menimpa nilainya untuk mencoba-coba. `mesh` = nama mesh
 * di GLB (default Body).
 */
export function BakedShell({ name, mesh = 'Body', brightness = 1 }) {
  const { geo, map } = useBakedModel(name);
  const k = useMemo(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return brightness;
    const v = Number(new URLSearchParams(window.location.search).get('shell'));
    return v > 0 ? v : brightness;
  }, [brightness]);
  return (
    <mesh geometry={geo[mesh]}>
      <meshBasicMaterial map={map} color={[k, k, k]} />
    </mesh>
  );
}
