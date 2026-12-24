/**
 * Perpustakaan (Arsip) versi Blender untuk Peta (keadaan pulih): kyōzō dua
 * tingkat dengan engawa berpagar, dinding shoji, jendela bulat, interior
 * rak buku, atap kawara bertingkat dan sōrin. Dibangun oleh
 * scripts/blender/arsip.py; oklusi ambien Cycles dipanggang ke tekstur.
 *
 * Dimuat dengan cara yang sama seperti MenaraJamModel (CSP: tanpa wasm,
 * tanpa fetch blob:, jadi tekstur terpisah dan atribut terkuantisasi yang
 * dikembalikan ke Float32 supaya grid tabrakan mode jalan dan raycast
 * membaca posisi biasa).
 *
 * Satuan model = satuan grup bangunan PetaArsip (sebelum skala 1,6).
 * Lentera dan andon (Glow) berkedip seperti versi lama; kertas shoji
 * (Paper) berkilau pelan. Semua mesh userData.noBatch lewat grup induk.
 */
import { Component, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toFloat } from './MenaraJamModel';
import { bangunanLama } from './linimasa/bahanBangunan';

const BASE = import.meta.env.BASE_URL || '/';
const GLB_URL = `${BASE}models/arsip.glb`;
const TEX_URL = `${BASE}models/arsip.webp`;

const prepared = new WeakMap();
/** { Body, Gold, Glow, Paper } geometri Float32 di ruang lokal bangunan. */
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

export default function ArsipModel({ nightRef }) {
  const gltf = useLoader(GLTFLoader, GLB_URL);
  const baked = useLoader(THREE.TextureLoader, TEX_URL);
  const geo = useMemo(() => prepareGeometries(gltf), [gltf]);
  useMemo(() => {
    baked.flipY = false;
    baked.colorSpace = THREE.SRGBColorSpace;
    baked.anisotropy = 8;
    baked.needsUpdate = true;
  }, [baked]);

  const glowRef = useRef();
  const paperRef = useRef();
  const glow = useRef(0.7);
  const paperGlow = useRef(0.2);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const night = nightRef?.current ?? 0;
    const k = Math.min(1, delta * 2);
    // Menyala lebih terang saat malam (ikut jam WIB), dihaluskan supaya tidak melompat.
    glow.current += (0.45 + night * 1.25 - glow.current) * k;
    paperGlow.current += (0.16 + night * 0.62 - paperGlow.current) * k;
    // Dua osilasi beda fase supaya kedipnya terasa seperti api, bukan LED.
    if (glowRef.current)
      glowRef.current.emissiveIntensity =
        glow.current * (1 + Math.sin(t * 2.3) * 0.12 + Math.sin(t * 5.1 + 1.7) * 0.06);
    if (paperRef.current) paperRef.current.emissiveIntensity = paperGlow.current * (1 + Math.sin(t * 0.6) * 0.12);
  });

  return (
    <group userData={{ noBatch: true }}>
      <mesh geometry={geo.Body}>
        <meshStandardMaterial ref={bangunanLama} map={baked} roughness={0.88} metalness={0} />
      </mesh>
      {geo.Gold && (
        <mesh geometry={geo.Gold}>
          <meshStandardMaterial
            color="#d2a24c"
            metalness={0.45}
            roughness={0.36}
            emissive="#5a3a12"
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
      {geo.Glow && (
        <mesh geometry={geo.Glow}>
          <meshStandardMaterial
            ref={glowRef}
            color="#f4d8b0"
            emissive="#e89858"
            emissiveIntensity={0.7}
            roughness={0.75}
          />
        </mesh>
      )}
      {geo.Paper && (
        <mesh geometry={geo.Paper}>
          <meshStandardMaterial
            ref={paperRef}
            color="#f2e6cc"
            emissive="#e8b878"
            emissiveIntensity={0.32}
            roughness={0.8}
          />
        </mesh>
      )}
    </group>
  );
}

/** Kalau GLB atau teksturnya gagal dimuat, tampilkan `fallback` (bangunan JSX lama). */
export class ArsipBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.warn('[Arsip] model gagal dimuat, pakai versi lama:', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
