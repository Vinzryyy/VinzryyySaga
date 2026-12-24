/**
 * Menara Jam versi Blender untuk Peta (keadaan pulih): dua yagura kembar,
 * honden kecil dengan dua lentera kertas, platform batu. Dibangun oleh
 * scripts/blender/menara_jam.py; oklusi ambien Cycles dipanggang ke dalam
 * tekstur warna.
 *
 * Kenapa dimuat begini (CSP vercel.json: tanpa wasm, tanpa fetch blob:):
 * - GLB tanpa gambar tertanam dan tanpa Draco/meshopt; tekstur dimuat
 *   terpisah lewat TextureLoader (flipY false, seperti aturan glTF).
 * - Atribut memakai KHR_mesh_quantization (didukung GLTFLoader tanpa
 *   dekoder). Sekali setelah dimuat, atribut dikembalikan ke Float32 dan
 *   transformasi node dipanggang, supaya grid tabrakan mode jalan,
 *   raycast dan RoomShadows membaca posisi biasa.
 *
 * Muka jam = CanvasTexture yang digambar ulang tiap menit dari jam WIB
 * (useWibHour, ikut ?hour= di dev), jadi kedelapan jam menunjukkan jam
 * sungguhan. Jendela, lentera dan muka jam menyala menurut `night`
 * (0 siang, 1 malam). Lonceng di yagura kiri berayun pelan, lebih kencang
 * saat disorot dan selama menit pertama tiap jam.
 *
 * Semua mesh di sini userData.noBatch (lewat grup induk): StaticBatch
 * tidak menggabungnya, jadi lonceng dan material yang berubah aman.
 */
import { Component, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useWibHour } from './hooks';
import { bangunanLama } from './linimasa/bahanBangunan';

const BASE = import.meta.env.BASE_URL || '/';
// Dipakai juga ruangan Menara Jam (components/taman/menara/) dengan skala ruangan.
export const GLB_URL = `${BASE}models/menara-jam.glb`;
export const TEX_URL = `${BASE}models/menara-jam.webp`;

/** Kembalikan atribut (boleh terkuantisasi/berselang) ke Float32 biasa. */
export function toFloat(attr) {
  const n = attr.count;
  const s = attr.itemSize;
  const out = new Float32Array(n * s);
  for (let i = 0; i < n; i++) {
    const k = i * s;
    out[k] = attr.getX(i);
    if (s > 1) out[k + 1] = attr.getY(i);
    if (s > 2) out[k + 2] = attr.getZ(i);
    if (s > 3) out[k + 3] = attr.getW(i);
  }
  return new THREE.BufferAttribute(out, s);
}

const prepared = new WeakMap();
/** { Body, Gold, Glow, Dials, Bell } geometri Float32 di ruang lokal menara. */
export function prepareGeometries(gltf) {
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
  // Lonceng berayun dari puncaknya: pindahkan pivot ke titik gantung.
  if (out.Bell) {
    const bb = out.Bell.boundingBox;
    const pivot = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y, (bb.min.z + bb.max.z) / 2);
    out.Bell.translate(-pivot.x, -pivot.y, -pivot.z);
    out.Bell.computeBoundingBox();
    out.Bell.computeBoundingSphere();
    out.bellPivot = pivot.toArray();
  }
  prepared.set(gltf, out);
  return out;
}

/** Gambar muka jam (kertas krem, 60 titik menit, 12 tanda jam, dua jarum). */
export function drawClockFace(canvas, hour) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  const c = S / 2;
  ctx.clearRect(0, 0, S, S);
  const bg = ctx.createRadialGradient(c, c * 0.9, S * 0.05, c, c, S * 0.52);
  bg.addColorStop(0, '#fbf3e2');
  bg.addColorStop(1, '#e6d4b0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(60,40,26,0.85)';
  ctx.lineWidth = S * 0.012;
  ctx.beginPath();
  ctx.arc(c, c, S * 0.455, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1e';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    const quarter = i % 15 === 0;
    ctx.save();
    ctx.translate(c + Math.sin(a) * S * 0.405, c - Math.cos(a) * S * 0.405);
    ctx.rotate(a);
    if (major) {
      const w = S * (quarter ? 0.034 : 0.022);
      const h = S * (quarter ? 0.1 : 0.072);
      ctx.fillRect(-w / 2, -h * 0.35, w, h);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, S * 0.007, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const h12 = ((hour % 12) + 12) % 12;
  const minutes = (((hour * 60) % 60) + 60) % 60;
  const hand = (angle, len, width, tail, color) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-width * 0.5, S * tail);
    ctx.lineTo(-width * 0.5, -S * len * 0.72);
    ctx.lineTo(0, -S * len);
    ctx.lineTo(width * 0.5, -S * len * 0.72);
    ctx.lineTo(width * 0.5, S * tail);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  ctx.shadowColor = 'rgba(40,24,12,0.35)';
  ctx.shadowBlur = S * 0.012;
  ctx.shadowOffsetY = S * 0.006;
  hand((h12 / 12) * Math.PI * 2, 0.25, S * 0.04, 0.05, '#2c1e15');
  hand((minutes / 60) * Math.PI * 2, 0.37, S * 0.026, 0.07, '#2c1e15');
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#c8963e';
  ctx.beginPath();
  ctx.arc(c, c, S * 0.032, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.arc(c, c, S * 0.012, 0, Math.PI * 2);
  ctx.fill();
}

function useClockFaceTexture(hour) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const t = new THREE.CanvasTexture(canvas);
    // UV glTF: v = 0 di atas, sama dengan baris pertama kanvas.
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => {
    drawClockFace(tex.image, hour);
    tex.needsUpdate = true;
  }, [tex, hour]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

const lerp = (a, b, t) => a + (b - a) * t;

export default function MenaraJamModel({ night = 0, hovered = false }) {
  const gltf = useLoader(GLTFLoader, GLB_URL);
  const baked = useLoader(THREE.TextureLoader, TEX_URL);
  const geo = useMemo(() => prepareGeometries(gltf), [gltf]);
  useMemo(() => {
    baked.flipY = false;
    baked.colorSpace = THREE.SRGBColorSpace;
    baked.anisotropy = 8;
    baked.needsUpdate = true;
  }, [baked]);

  const hour = useWibHour();
  const face = useClockFaceTexture(hour);
  const onTheHour = ((hour % 1) + 1) % 1 < 1 / 60;

  const glowRef = useRef();
  const dialRef = useRef();
  const bellRef = useRef();
  const swing = useRef(0.05);

  useFrame((state, delta) => {
    const k = Math.min(1, delta * 3);
    const hover = hovered ? 1 : 0;
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = lerp(
        glowRef.current.emissiveIntensity,
        0.1 + night * 1.55 + hover * 0.2,
        k,
      );
    }
    if (dialRef.current) {
      dialRef.current.emissiveIntensity = lerp(
        dialRef.current.emissiveIntensity,
        0.06 + night * 0.75 + hover * 0.12,
        k,
      );
    }
    if (bellRef.current) {
      const target = onTheHour ? 0.32 : hovered ? 0.2 : 0.05;
      swing.current = lerp(swing.current, target, Math.min(1, delta * 1.5));
      const t = state.clock.elapsedTime;
      bellRef.current.rotation.x = Math.sin(t * 2.4) * swing.current;
      bellRef.current.rotation.z = Math.sin(t * 1.7 + 1.1) * swing.current * 0.35;
    }
  });

  return (
    <group userData={{ noBatch: true }}>
      <mesh geometry={geo.Body}>
        <meshStandardMaterial ref={bangunanLama} map={baked} roughness={0.9} metalness={0} />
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
            color="#f2dcb2"
            emissive="#ffbf72"
            emissiveIntensity={0.1 + night * 1.55}
            roughness={0.75}
          />
        </mesh>
      )}
      {geo.Dials && (
        <mesh geometry={geo.Dials}>
          <meshStandardMaterial
            ref={dialRef}
            map={face}
            emissiveMap={face}
            emissive="#ffe4bc"
            emissiveIntensity={0.06 + night * 0.75}
            roughness={0.55}
          />
        </mesh>
      )}
      {geo.Bell && (
        <mesh ref={bellRef} geometry={geo.Bell} position={geo.bellPivot}>
          <meshStandardMaterial
            color="#d2a24c"
            metalness={0.45}
            roughness={0.32}
            emissive="#5a3a12"
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Kalau GLB atau teksturnya gagal dimuat (jaringan, file hilang), tampilkan
 * `fallback` (menara versi lama) alih-alih menjatuhkan seluruh Canvas.
 */
export class MenaraJamBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.warn('[MenaraJam] model gagal dimuat, pakai versi lama:', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
