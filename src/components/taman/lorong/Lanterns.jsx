/**
 * Cahaya Lorong Pohon: lentera kertas (chōchin) yang tergantung dari
 * busur terowongan dan dahan pohon tua, lentera batu kasuga di sepanjang
 * padang (yang ketiga padam, cerita lama), dan sedikit lampu titik
 * sungguhan untuk pendar hangat di dalam terowongan dan di ujung jalan.
 *
 * Saat bintang terbaru diklik (peristiwa 'recent') semua api berkedip
 * serempak lalu menyala lebih terang, seperti dulu.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { stoneLanternGeometries } from '../kit/stoneLantern';
import { townMaterial } from '../kit/materials';
import { useBakedProps } from '../kit/BakedProps';
import { getWind } from '../r1/utils';
import { softGlowTexture } from './glow';
import { STONE_LANTERNS, groundY } from './layout';

// Warna kertas lentera: [kertas, cahaya].
const PAPER = { cream: ['#f4e3c2', '#ffaa55'], red: ['#c9473a', '#ff5e34'] };
const GLOW = 0.95;

let paperGeo = null;
/** Badan lentera (lathe bergaris rusuk) + tutup atas/bawah + tali satuan. */
function paperGeometries() {
  if (paperGeo) return paperGeo;
  const prof = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const y = -0.17 + t * 0.34;
    const r = 0.075 + Math.sin(t * Math.PI) * 0.105;
    prof.push(new THREE.Vector2(r, y));
  }
  const body = new THREE.LatheGeometry(prof, 20);
  const pos = body.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    // Rusuk bambu tiap ±2,4 cm: garis gelap tipis, ikut meredupkan pendar.
    const rib = Math.pow(Math.abs(Math.cos((y + 0.17) * Math.PI * 14)), 14);
    const v = 1 - rib * 0.6;
    col[i * 3] = v;
    col[i * 3 + 1] = v;
    col[i * 3 + 2] = v;
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cap = new THREE.CylinderGeometry(0.08, 0.085, 0.035, 14);
  const cord = new THREE.CylinderGeometry(0.006, 0.006, 1, 5);
  cord.translate(0, -0.5, 0);
  paperGeo = { body, cap, cord };
  return paperGeo;
}

function sigBoost(signatureEvent, t) {
  if (signatureEvent?.type !== 'recent') return 0;
  const dt = t - signatureEvent.time;
  if (dt < 0 || dt > 3.2) return 0;
  // Dua kedip cepat serempak, lalu nyala terang yang memudar.
  if (dt < 0.6) return Math.cos(dt * Math.PI * 6) * 0.5;
  return (1 - (dt - 0.6) / 2.6) * 0.7;
}

function PaperLantern({ def, index, signatureEvent, capMat }) {
  const swing = useRef();
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      color: PAPER[def.k][0],
      emissive: PAPER[def.k][1],
      emissiveIntensity: GLOW,
      roughness: 0.75,
    });
    // Pendar ikut warna verteks, jadi rusuk bambu tampak di kertas yang menyala.
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        'vec3 totalEmissiveRadiance = emissive;',
        'vec3 totalEmissiveRadiance = emissive * vColor.rgb;',
      );
    };
    m.customProgramCacheKey = () => 'lorong-paper';
    return m;
  }, [def.k]);
  const glowRef = useRef();
  useEffect(() => () => mat.dispose(), [mat]);
  const g = paperGeometries();
  const phase = index * 1.37;
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const w = getWind(t, phase);
    if (swing.current) {
      swing.current.rotation.z = w.total * 0.05 + Math.sin(t * 1.1 + phase) * 0.025;
      swing.current.rotation.x = w.sway * 0.03 + Math.sin(t * 0.8 + phase * 2) * 0.02;
    }
    const flick = 0.93 + Math.sin(t * 7.3 + phase) * 0.04 + Math.sin(t * 13.1 + phase * 2) * 0.03;
    const e = (GLOW + sigBoost(signatureEvent, t) * GLOW) * flick;
    mat.emissiveIntensity = e;
    if (glowRef.current) glowRef.current.material.opacity = 0.3 * (e / GLOW);
  });
  return (
    <group position={def.p}>
      <group ref={swing}>
        <mesh geometry={g.cord} scale={[1, def.L, 1]} material={capMat} userData={{ noShadow: true }} />
        <group position={[0, -def.L - 0.19, 0]}>
          <mesh geometry={g.cap} position={[0, 0.18, 0]} material={capMat} userData={{ noCast: true }} />
          <mesh geometry={g.body} material={mat} userData={{ noCast: true }} />
          <mesh geometry={g.cap} position={[0, -0.18, 0]} material={capMat} userData={{ noCast: true }} />
          <sprite ref={glowRef} scale={[1.25, 1.25, 1]} renderOrder={2}>
            <spriteMaterial
              map={softGlowTexture()}
              color={PAPER[def.k][1]}
              transparent
              opacity={0.32}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </sprite>
        </group>
      </group>
    </group>
  );
}

function StoneLanterns({ signatureEvent }) {
  const geo = stoneLanternGeometries();
  const mats = useMemo(
    () => ({
      stone: townMaterial('#8d887d', { roughness: 0.95, amp: 0.22, dirt: 0.55, scale: 3.2, grime: 0.4 }),
      roof: townMaterial('#7a756b', { roughness: 0.95, amp: 0.2, dirt: 0.5, scale: 3 }),
      lit: new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffad55', emissiveIntensity: 2.2, roughness: 0.6 }),
      dead: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 1 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const b = sigBoost(signatureEvent, t);
    mats.lit.emissiveIntensity = (2.2 + b * 2) * (0.95 + Math.sin(t * 6.1) * 0.03 + Math.sin(t * 11.7) * 0.02);
  });
  // Badan batu dari Blender (lorong_props.py, dimodel pada skala 1,36); inti api tetap di sini.
  const baked = useBakedProps();
  return STONE_LANTERNS.map((l, i) => (
    <group key={i} position={[l.x, groundY(l.x, l.z) - 0.02, l.z]} rotation={[0, l.phase, 0]} scale={1.36}>
      {baked ? (
        <mesh geometry={baked.geo.Lentera} material={baked.material} scale={1 / 1.36} castShadow receiveShadow />
      ) : (
        <>
          <mesh geometry={geo.stone} material={mats.stone} castShadow receiveShadow />
          <mesh geometry={geo.roof} material={mats.roof} castShadow receiveShadow />
        </>
      )}
      <mesh geometry={geo.glow} material={l.dead ? mats.dead : mats.lit} userData={{ noShadow: true }} />
    </group>
  ));
}

/** Lampu titik sungguhan: sedikit saja (tiap lampu menambah biaya semua material). */
function WarmLights({ isMobile, signatureEvent }) {
  const refs = useRef([]);
  const lights = useMemo(
    () =>
      isMobile
        ? [
            { p: [0, 3.0, -0.6], i: 10, d: 11 },
            { p: [0, 2.6, -34.0], i: 11, d: 14 },
          ]
        : [
            { p: [0, 3.0, 1.6], i: 7, d: 9 },
            { p: [0, 2.9, -2.6], i: 7, d: 9 },
            { p: [1.7, 1.5, -13.4], i: 2.2, d: 5 },
            { p: [0, 3.0, -30.4], i: 7, d: 9 },
            { p: [0, 2.6, -34.0], i: 11, d: 14 },
          ],
    [isMobile],
  );
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const b = sigBoost(signatureEvent, t);
    lights.forEach((l, i) => {
      const L = refs.current[i];
      if (L) L.intensity = l.i * (1 + b * 0.8) * (0.96 + Math.sin(t * 5.3 + i) * 0.04);
    });
  });
  return lights.map((l, i) => (
    <pointLight
      key={i}
      ref={(el) => {
        refs.current[i] = el;
      }}
      position={l.p}
      color="#ffb065"
      intensity={l.i}
      distance={l.d}
      decay={2}
      userData={{ noShadow: true }}
    />
  ));
}

/**
 * tunnelHang: [{ p: Vector3, L, red }] dari busur terowongan;
 * bigTreeHang: [Vector3] dari dahan bawah pohon tua (Trees.jsx).
 */
export default function LorongLanterns({ isMobile, signatureEvent, tunnelHang = [], bigTreeHang = [] }) {
  const capMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1d1714', roughness: 0.55, metalness: 0.1 }), []);
  useEffect(() => () => capMat.dispose(), [capMat]);
  const defs = useMemo(
    () => [
      ...tunnelHang.map((h) => ({ p: [h.p.x, h.p.y, h.p.z], L: h.L, k: h.red ? 'red' : 'cream' })),
      ...bigTreeHang.slice(0, isMobile ? 3 : 5).map((p, i) => ({ p: [p.x, p.y, p.z], L: 0.5 + (i % 3) * 0.18, k: i % 2 ? 'red' : 'cream' })),
    ],
    [tunnelHang, bigTreeHang, isMobile],
  );
  return (
    <>
      {defs.map((d, i) => (
        <PaperLantern key={i} def={d} index={i} signatureEvent={signatureEvent} capMat={capMat} />
      ))}
      <StoneLanterns signatureEvent={signatureEvent} />
      <WarmLights isMobile={isMobile} signatureEvent={signatureEvent} />
    </>
  );
}
