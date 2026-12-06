/**
 * JapaneseFestivalDecor — Japanese matsuri-themed festival elements
 * untuk lengkapin festival vibes ArmeniacaTown (Tier 1+2).
 *
 * Tier 1 (festivalPrep, count >= 8000):
 *   - Yatai (2 gerobak makanan kit dekat gerbang path)
 *   - KohakuMaku (tirai merah-putih di bambu, kiri-kanan gerbang)
 *   - Tanzaku (paper wishes tied to bamboo cluster near Pohon)
 *
 * Tier 2 (festivalPeak, count >= 9000):
 *   - (taiko kini bagian dari panggung pulih, lihat kit/stageKit)
 *   - Festival masks (kitsune + oni hanging di yatai roofs)
 *   - SkyLanterns (4 origami lanterns naik perlahan ke langit)
 *
 * Tone: rural matsuri kecil (kota kecil yang akhirnya rame lagi),
 * BUKAN Akihabara neon. Warm soft lighting, slightly weathered. Pasangan
 * narrative: warga balik → stall reopen → festival kick off.
 *
 * Position safety: semua titik >=1.8 unit dari landmark mayor (Pohon
 * [0,0,0], Gerbang [0,0,8.5], Telaga [-7,0,-1], Arsip [7,0,-1], Menara
 * [0,0,-8], Panggung [5,0,5], Aula [5,0,-5], Air Mancur [-3,0,3.5]).
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import '../kit/register';
import { softGlowTexture } from '../lorong/glow';
import { BakedPiece } from '../kit/BakedProps';
import { POHON_HANG_POINTS } from './PohonTerakhir';
import {
  disposeSet,
  festivalBodyMaterial,
  festivalClothMaterial,
  festivalGlowMaterial,
  kohakuGeometry,
  yataiGeometry,
} from './town/festivalKit';

const FESTIVAL_PREP = 8000;
const FESTIVAL_PEAK = 9000;

// ── Yatai (Food Stall) ───────────────────────────────────────────────
// Dua gerobak makanan dari kit (town/festivalKit): papan berurat, roda,
// atap sirap, noren bergambar, chōchin, dagangan. Yakitori di barat
// gerbang, dango di timur. Dulu kotak + bola; yatai barat juga menumpuk
// dengan kios pasar a (-1,5, 6,5), jadi dipindah ke (-3,05, 7,0).
// Topeng kitsune / oni muncul di puncak festival.
const YATAI_DEFS = [
  { pos: [-3.05, 0, 7.0], rot: 0.75, kind: 0 },
  { pos: [2.2, 0, 6.4], rot: -0.4, kind: 1 },
];
const SMOKE_PUFFS = 3;

const Yatai = ({ pos, rot, kind, showMask, idx }) => {
  const set = useMemo(() => yataiGeometry(kind), [kind]);
  useEffect(() => () => disposeSet(set), [set]);
  const puffs = useRef([]);
  // Asap panggangan / uap ketel: sprite lembut naik, membesar, memudar.
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const [sx, sy, sz] = set.smoke;
    for (let i = 0; i < SMOKE_PUFFS; i++) {
      const p = puffs.current[i];
      if (!p) continue;
      const c = ((t + idx * 1.3 + (i * 3.2) / SMOKE_PUFFS) / 3.2) % 1;
      p.position.set(sx + Math.sin(t * 0.7 + i * 2.1) * 0.03 + c * 0.05, sy + c * 0.42, sz + Math.cos(t * 0.6 + i) * 0.02);
      p.scale.setScalar(0.07 + c * 0.24);
      p.material.opacity = Math.sin(Math.PI * c) * (kind === 0 ? 0.3 : 0.2);
    }
  });
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <BakedPiece name={`Yatai${kind}`}>
        <mesh geometry={set.body} material={festivalBodyMaterial()} />
      </BakedPiece>
      <mesh geometry={set.glow} material={festivalGlowMaterial()} userData={{ noCast: true }} />
      <mesh geometry={set.cloth} material={festivalClothMaterial('noren')} />
      {showMask && <mesh geometry={set.mask} material={festivalBodyMaterial()} />}
      {Array.from({ length: SMOKE_PUFFS }, (_, i) => (
        <sprite
          key={i}
          ref={(m) => {
            puffs.current[i] = m;
          }}
        >
          <spriteMaterial map={softGlowTexture()} color={kind === 0 ? '#cfc8bf' : '#f2eee8'} transparent opacity={0} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

const Yatais = ({ count }) => {
  if (count < FESTIVAL_PREP) return null;
  const showMask = count >= FESTIVAL_PEAK; // mask reveal di Tier 2
  return (
    <>
      {YATAI_DEFS.map((y, i) => (
        <Yatai key={`yatai-${i}`} {...y} idx={i} showMask={showMask} />
      ))}
    </>
  );
};

// ── Kohaku-maku (Red-White Curtain) ──────────────────────────────────
// Tirai merah-putih di tali antara dua bambu, di belakang bangku kiri
// dan kanan gerbang, sayapnya membuka ke luar (menyambut yang datang).
// Dulu dua panel bergaris yang melayang di udara tanpa tiang.
const KOHAKU_DEFS = [
  { pos: [-1.72, 0, 8.95], rot: 0.22 },
  { pos: [1.72, 0, 8.95], rot: -0.22 },
];

const KohakuPanel = ({ pos, rot }) => {
  const set = useMemo(() => kohakuGeometry(1.0), []);
  useEffect(() => () => disposeSet(set), [set]);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <BakedPiece name="KohakuTiang">
        <mesh geometry={set.body} material={festivalBodyMaterial()} />
      </BakedPiece>
      <mesh geometry={set.cloth} material={festivalClothMaterial('plain')} />
    </group>
  );
};

const KohakuMaku = ({ count }) => {
  if (count < FESTIVAL_PREP) return null;
  return (
    <>
      {KOHAKU_DEFS.map((p, i) => (
        <KohakuPanel key={`koh-${i}`} {...p} />
      ))}
    </>
  );
};

// ── Tanzaku (Paper Wishes) ───────────────────────────────────────────
// Small colored paper strips tied ke bamboo branches dekat Pohon area.
// Like tanabata festival. 12 strips distributed di volume sekitar
// canopy area Pohon, 5 warna alternasi.
const TANZAKU_COLORS = ['#f4a8c0', '#f4d088', '#88c8e8', '#a8e8a0', '#f8f0d4'];
const TANZAKU_COUNT = 12;

const TanzakuStrip = ({ idx }) => {
  const meshRef = useRef();
  // Diikat di dahan Pohon Terakhir (titik gantung dari PohonTerakhir.jsx),
  // tali 0,12–0,34 supaya kertasnya menggantung di ketinggian berbeda.
  // Dulu melayang di cincin sekitar pohon dengan tali ke "dahan bayangan",
  // yang di tinggi mata terlihat terapung di udara.
  const s3 = ((idx * 3145927) % 1009) / 1009;
  const hang = POHON_HANG_POINTS[idx % POHON_HANG_POINTS.length];
  const cord = 0.12 + s3 * 0.22;
  const x = hang[0];
  const y = hang[1] - 0.02 - cord;
  const z = hang[2];
  const color = TANZAKU_COLORS[idx % TANZAKU_COLORS.length];
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    // Wind gust sync — same formula sebagai FestivalLanterns (period 9s,
    // peak 2.2x). Sync atmospheric feel — semua kena angin barengan.
    const gustMul = 1 + Math.max(0, Math.sin((t / 9) * Math.PI * 2)) * 1.2;
    meshRef.current.rotation.z = 0.12 * gustMul * Math.sin(t * 1.0 + idx * 0.7);
    meshRef.current.rotation.x = 0.08 * gustMul * Math.sin(t * 0.8 + idx * 0.5);
  });
  return (
    <group position={[x, y, z]}>
      {/* Tali ke dahan */}
      <mesh position={[0, 0.02 + cord / 2, 0]}>
        <townCylinderGeometry args={[0.003, 0.003, cord, 4]} />
        <meshStandardMaterial color="#3a2818" roughness={0.95} />
      </mesh>
      {/* Paper strip — thin rectangle dangling */}
      <mesh ref={meshRef} position={[0, -0.05, 0]}>
        <planeGeometry args={[0.06, 0.16]} />
        <meshStandardMaterial
          color={color}
          side={THREE.DoubleSide}
          roughness={0.85}
          emissive={color}
          emissiveIntensity={0.08}
        />
      </mesh>
    </group>
  );
};

const Tanzaku = ({ count }) => {
  if (count < FESTIVAL_PREP) return null;
  return (
    <>
      {Array.from({ length: TANZAKU_COUNT }).map((_, i) => (
        <TanzakuStrip key={`tz-${i}`} idx={i} />
      ))}
    </>
  );
};

// Taiko dulu di sini (kotak + silinder di tengah Panggung, melayang di
// depan papan latar). Sekarang bagian dari panggung pulih
// (kit/stageKit.stageDrumGeometry, tampil saat puncak festival).

// ── Sky Lanterns (Rising) ────────────────────────────────────────────
// 4 origami-style square lanterns naik perlahan dari Y=1 → Y=8, recycle
// per cycle 15-20s. Festival peak only. Beda dari FloatingPaperLanterns
// existing (horizontal float di air). Sky lanterns = naik VERTIKAL.
const SKY_LANTERN_COUNT = 4;

const SkyLantern = ({ idx }) => {
  const groupRef = useRef();
  const matRef = useRef();
  // Trail glow refs — 3 trail particles per lantern, position offset below
  // with lag effect (each trail follows lantern with delay).
  const trailRefs = useRef([]);
  const trailMatRefs = useRef([]);
  // Deterministic base position (sebar di plaza area)
  const sx = (((idx * 2654435761) % 997) / 997 - 0.5) * 8;
  const sz = (((idx * 1597463) % 991) / 991 - 0.5) * 8;
  const cycleLen = 15 + (idx % 3) * 2; // 15-19s
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const cycleT = ((t + idx * 3) / cycleLen) % 1;
    // Rise Y=1 → Y=8 linear
    const y = 1 + cycleT * 7;
    // Sway
    const swayX = sx + 0.3 * Math.sin(t * 0.5 + idx);
    const swayZ = sz + 0.3 * Math.cos(t * 0.4 + idx);
    groupRef.current.position.x = swayX;
    groupRef.current.position.z = swayZ;
    groupRef.current.position.y = y;
    groupRef.current.rotation.y = t * 0.15 + idx;
    // Fade in/out — visible mid-cycle
    const fade = Math.sin(cycleT * Math.PI);
    if (matRef.current) {
      matRef.current.opacity = fade * 0.85;
      matRef.current.emissiveIntensity = 0.4 + fade * 0.3;
    }
    // Trail glow — 3 particles trailing below lantern dengan progressive
    // lag (0.5, 1.0, 1.5 s delay) supaya kerasa stream of light. Each
    // particle posisinya cuma offset Y down dari lantern current pos,
    // dengan opacity decay per-particle.
    for (let i = 0; i < 3; i++) {
      const m = trailRefs.current[i];
      const mat = trailMatRefs.current[i];
      if (!m || !mat) continue;
      const lag = (i + 1) * 0.18; // 0.18, 0.36, 0.54 unit di bawah
      m.position.y = y - lag;
      m.position.x = swayX + (Math.sin(t * 0.5 + idx) * 0.15 * (1 - i / 3));
      m.position.z = swayZ + (Math.cos(t * 0.4 + idx) * 0.15 * (1 - i / 3));
      // Opacity decays per-particle (closer = brighter)
      mat.opacity = fade * 0.45 * (1 - i * 0.3);
    }
  });
  return (
    <>
      <group ref={groupRef}>
        {/* Box body lantern */}
        <mesh>
          <townBoxGeometry args={[0.16, 0.18, 0.16]} />
          <meshStandardMaterial
            ref={matRef}
            color="#f4d8a0"
            emissive="#f4a868"
            emissiveIntensity={0.5}
            transparent
            opacity={0.85}
            roughness={0.7}
            toneMapped={false}
          />
        </mesh>
        {/* Top cap */}
        <mesh position={[0, 0.1, 0]}>
          <townBoxGeometry args={[0.08, 0.02, 0.08]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        {/* Bottom cap */}
        <mesh position={[0, -0.1, 0]}>
          <townBoxGeometry args={[0.1, 0.02, 0.1]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
      </group>
      {/* Trail glow — 3 small spheres trailing below lantern, sized
          decreasing (0.06 → 0.04 → 0.025), warm glow. Posisi di-update
          per-frame mengikuti lantern dengan lag offset. */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={`trail-${i}`}
          ref={(m) => {
            trailRefs.current[i] = m;
          }}
        >
          <sphereGeometry args={[0.06 - i * 0.015, 6, 5]} />
          <meshBasicMaterial
            ref={(m) => {
              trailMatRefs.current[i] = m;
            }}
            color="#f4c868"
            transparent
            opacity={0}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
};

const SkyLanterns = ({ count }) => {
  if (count < FESTIVAL_PEAK) return null;
  return (
    <>
      {Array.from({ length: SKY_LANTERN_COUNT }).map((_, i) => (
        <SkyLantern key={`sky-${i}`} idx={i} />
      ))}
    </>
  );
};

// ── Main Export ──────────────────────────────────────────────────────
const JapaneseFestivalDecor = ({ count = 0, loaded = false }) => {
  if (!loaded) return null;
  return (
    <>
      <Yatais count={count} />
      <KohakuMaku count={count} />
      <Tanzaku count={count} />
      <SkyLanterns count={count} />
    </>
  );
};

export default JapaneseFestivalDecor;
