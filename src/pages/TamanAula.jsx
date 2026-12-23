/**
 * ArmeniacaTown — Petak R6: Aula (working name, naming TBD).
 *
 * Virtual replica dari pavilion offline event di FX Sudirman untuk
 * seitansai Eli (15 Juni 2026 — date placeholder, tunggu jadwal resmi
 * dari office JKT48). Tujuan: fans yang gak bisa datang offline event
 * tetap bisa "berkunjung" liat setup venue secara virtual.
 *
 * Design source: public/STSVanue.png — 3-wall indoor pavilion dengan:
 *   - Back wall: heading "KEBAIKAN APA YANG SUDAH KAMU LAKUKAN?"
 *                + grid sticky notes pastel 7x5 (decorative/empty di
 *                virtual karena content sticky notes hidup di event
 *                fisik, virtual ini display-only)
 *   - 5 spotlight ilumination dari top back wall
 *   - Side walls (kiri+kanan): 4 sertifikat donasi each (dari
 *                data/galeriKebaikan.js)
 *   - Center: table + glass bowl + mascot placeholder
 *   - Floral foreground: bunga warna-warni di perimeter
 *
 * Gating: date-locked via SITE_CONFIG.aulaGaleri.eventDateIso
 * (configurable — update saat JKT48 office umumkan jadwal resmi).
 * Pre-event UI: countdown chip "Buka X hari lagi".
 *
 * Status: scaffold awal — single-file, display-only, no drought
 * variant, mascot placeholder. Bisa di-refactor ke modular (mirror
 * r4 MenaraJam structure) saat scope expand.
 */

import React, { Suspense, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stats, Text } from '@react-three/drei';
import {
  Bloom,
  EffectComposer,
  N8AO,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import { useIsTouchDevice } from '../hooks/useMediaQuery';
import { KEBAIKAN_ENTRIES } from '../data/galeriKebaikan';
import '../components/taman/look/townShaders';
import '../components/taman/kit/register';
import RoomShadows from '../components/taman/kit/RoomShadows';
import { BakedShell, ModelBoundary } from '../components/taman/peta/BakedModel';
import AulaWarga from '../components/taman/kit/WargaBicara';
import DindingInteraktif from '../components/taman/aula/DindingInteraktif';
import { CertPanel, NotePanel } from '../components/taman/aula/AulaPanel';
import { countNotes, getNotes, removeNote, subscribeNotes, writeNote } from '../components/taman/aula/aulaKebaikan';
import { pelukisLines, pengunjungLines, topiLines } from '../components/taman/aula/wargaAula';

// ============================================================
// Constants — pavilion dimensions
// ============================================================

const PAVILION = {
  width: 12,
  depth: 10,
  height: 6,
  wallThickness: 0.12,
  floorY: 0,
};

const BACK_WALL_Z = -PAVILION.depth / 2;
const LEFT_WALL_X = -PAVILION.width / 2;
const RIGHT_WALL_X = PAVILION.width / 2;

// Sticky note grid (7 cols × 5 rows = 35 notes)
// Palette scattered random (sesuai design — bukan strict per-row)
const STICKY = {
  cols: 7,
  rows: 5,
  size: 0.42,
  spacing: 0.55,
  // Pastel pool — random pick per cell
  palette: [
    '#f4c5d5', // pink
    '#f4a8b8', // coral
    '#f4dba5', // yellow-cream
    '#fae0a0', // soft yellow
    '#f4c898', // peach
    '#c5e3c5', // mint
    '#a8d8c8', // teal
    '#b8d6e8', // light blue
    '#90c0e0', // sky blue
    '#d4c4e8', // lavender
    '#c8a8d8', // soft purple
  ],
};

// Warna kertas di sel i (rumus yang sama dengan StickyNoteGrid).
const noteColor = (i) => {
  const r = Math.floor(i / STICKY.cols);
  const c = i % STICKY.cols;
  return STICKY.palette[(r * 13 + c * 7 + r * c * 3) % STICKY.palette.length];
};

// Warga Aula (spec sama dengan di Peta, ReturningResidents.jsx). Pelukis
// menggambar ruangan di buku sketsanya; pengunjung membaca sertifikat.
const PELUKIS = {
  body: 'tall',
  outfit: 'shirt',
  top: '#ebe4d2',
  bottom: '#3e4a5e',
  gear: ['beret', 'scarf', 'book'],
  book: '#2e3a4a',
  hatColor: '#7a3d52',
  scarf: '#d8a03a',
  skin: '#e0c0a0',
  hair: '#5a4030',
  hairStyle: 'bob',
  shoes: '#2e2620',
};
const PENGUNJUNG = {
  body: 'medium',
  outfit: 'robe',
  top: '#3f5f8a',
  pattern: 'flowers',
  accent: '#e4ecf2',
  obi: '#e0a040',
  collar: '#f2ece0',
  skin: '#e8c8a8',
  hair: '#2a1f1a',
  hairStyle: 'bun',
  hairPin: '#e05a6a',
  feet: 'geta',
  socks: '#f5f1e8',
};

// Pavilion palette
const PALETTE = {
  wallCream: '#f5efe6',
  floorGray: '#9aa0a8',
  tableWood: '#a07555',
  tableLeg: '#7a5a40',
  bowlGlass: '#e8f0f5',
  mascotDark: '#1a1820',
  certificateBg: '#f0e8d8',
  certificateBorder: '#3a2818',
  spotlightWarm: '#ffe8c8',
};

// Floral palette (pop-art)
const FLORAL_COLORS = [
  '#f48aa8', // hot pink
  '#f4a050', // orange
  '#c878d8', // magenta
  '#5ac8d8', // teal
  '#7898d8', // blue
  '#f4d870', // mustard
  '#a8d488', // green
];

// ============================================================
// Geometry primitives
// ============================================================

const Floor = () => (
  <mesh
    rotation={[-Math.PI / 2, 0, 0]}
    position={[0, PAVILION.floorY, 0]}
    receiveShadow={false}
  >
    <planeGeometry args={[PAVILION.width + 6, PAVILION.depth + 6]} />
    <meshStandardMaterial color={PALETTE.floorGray} roughness={0.95} />
  </mesh>
);

const BackWall = () => (
  <mesh position={[0, PAVILION.height / 2, BACK_WALL_Z]}>
    <townBoxGeometry
      args={[PAVILION.width, PAVILION.height, PAVILION.wallThickness]}
    />
    <meshStandardMaterial color={PALETTE.wallCream} roughness={0.85} />
  </mesh>
);

const SideWall = ({ side }) => {
  const x = side === 'left' ? LEFT_WALL_X : RIGHT_WALL_X;
  return (
    <mesh position={[x, PAVILION.height / 2, 0]}>
      <townBoxGeometry
        args={[PAVILION.wallThickness, PAVILION.height, PAVILION.depth]}
      />
      <meshStandardMaterial color={PALETTE.wallCream} roughness={0.85} />
    </mesh>
  );
};

// ============================================================
// Heading text — "KEBAIKAN APA YANG SUDAH KAMU LAKUKAN?"
// Multi-color per-word — match hand-drawn pop-art design.
// ============================================================

// Satu Text per baris dengan colorRanges (warna per kata), jadi jarak
// antar kata mengikuti lebar huruf asli. Dulu tiap kata Text terpisah
// dengan lebar ditebak dari jumlah huruf, sehingga kata saling tumpang
// ("SUDAHKAMULAKUKAN?"). troika memakai warna glyph apa adanya sebagai
// nilai linear, jadi hex sRGB dikonversi dulu lewat THREE.Color.
const HEADING_LINES = [
  {
    y: 0.25,
    words: [
      ['KEBAIKAN', '#e85a78'], // pink-red
      ['APA', '#f4b020'], // yellow-orange
      ['YANG', '#4a90c8'], // blue
    ],
  },
  {
    y: -0.25,
    words: [
      ['SUDAH', '#5ab058'], // green
      ['KAMU', '#c060c0'], // magenta
      ['LAKUKAN?', '#e85a78'], // pink-red
    ],
  },
];

const linearColorInt = (hex) => {
  const c = new THREE.Color(hex);
  return (Math.round(c.r * 255) << 16) | (Math.round(c.g * 255) << 8) | Math.round(c.b * 255);
};

const HeadingText = () => {
  const z = BACK_WALL_Z + PAVILION.wallThickness / 2 + 0.02;
  const lines = useMemo(
    () =>
      HEADING_LINES.map(({ y, words }) => {
        let text = '';
        const colorRanges = {};
        words.forEach(([word, color], i) => {
          if (i) text += ' ';
          colorRanges[text.length] = linearColorInt(color);
          text += word;
        });
        return { y, text, colorRanges };
      }),
    [],
  );
  return (
    <group position={[0, 5.1, z]}>
      {lines.map((line) => (
        <Text
          key={line.y}
          position={[0, line.y, 0]}
          fontSize={0.36}
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.02}
          fontWeight={700}
          colorRanges={line.colorRanges}
        >
          {line.text}
        </Text>
      ))}
    </group>
  );
};

// ============================================================
// Sticky note grid — 7×5 pastel notes, empty (decorative)
// ============================================================

const StickyNote = ({ position, color, rotation }) => (
  <group position={position} rotation={[0, 0, rotation]}>
    <mesh>
      <planeGeometry args={[STICKY.size, STICKY.size]} />
      <meshStandardMaterial
        color={color}
        roughness={0.75}
        side={THREE.DoubleSide}
      />
    </mesh>
    {/* Subtle shadow di sticky note (sedikit lebih gelap dari color base) */}
    <mesh position={[0.015, -0.015, -0.001]}>
      <planeGeometry args={[STICKY.size, STICKY.size]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.08} />
    </mesh>
  </group>
);

const StickyNoteGrid = () => {
  const baked = useContext(BakedIsi);
  const z = BACK_WALL_Z + PAVILION.wallThickness / 2 + 0.015;
  const totalW = (STICKY.cols - 1) * STICKY.spacing;
  const totalH = (STICKY.rows - 1) * STICKY.spacing;
  const baseY = 3.0;
  const notes = useMemo(() => {
    const arr = [];
    for (let r = 0; r < STICKY.rows; r++) {
      for (let c = 0; c < STICKY.cols; c++) {
        const x = c * STICKY.spacing - totalW / 2;
        const y = baseY - (r * STICKY.spacing - totalH / 2);
        // Deterministic pseudo-random color pick per cell
        const colorIdx = (r * 13 + c * 7 + r * c * 3) % STICKY.palette.length;
        const seed = (r * 7 + c * 3) % 10;
        const tilt = ((seed - 5) / 5) * 0.07;
        arr.push({
          pos: [x, y, z],
          color: STICKY.palette[colorIdx],
          rotation: tilt,
          key: `note-${r}-${c}`,
        });
      }
    }
    return arr;
  }, [z, totalW, totalH, baseY]);
  if (baked) return null;
  return (
    <>
      {notes.map((n) => (
        <StickyNote
          key={n.key}
          position={n.pos}
          color={n.color}
          rotation={n.rotation}
        />
      ))}
    </>
  );
};

// ============================================================
// Side wall certificates — 4 per side, pulled from KEBAIKAN_ENTRIES
// ============================================================

// Side wall paper — match design: simple shaded paper rectangle dengan
// minimal text label "DONASIKAN KEKUATAN" / generic stamp vibe. Bukan
// certificate panjang. Border darker untuk depth, paper warm white.
const Certificate = ({ position, rotation, entry, index }) => {
  const baked = useContext(BakedIsi);
  const w = 1.2;
  const h = 0.85;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {!baked && (
        <>
      {/* Outer dark shading (frame thickness illusion) */}
      <mesh position={[0.02, -0.02, -0.002]}>
        <planeGeometry args={[w + 0.05, h + 0.05]} />
        <meshBasicMaterial color="#3a2818" transparent opacity={0.5} />
      </mesh>
      {/* Paper body — warm cream */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#f5ede0" roughness={0.85} />
      </mesh>
      {/* Inner darker frame inset (top + bottom strips) */}
      <mesh position={[0, h / 2 - 0.06, 0.001]}>
        <planeGeometry args={[w - 0.16, 0.06]} />
        <meshBasicMaterial color="#3a2818" />
      </mesh>
      <mesh position={[0, -(h / 2 - 0.06), 0.001]}>
        <planeGeometry args={[w - 0.16, 0.06]} />
        <meshBasicMaterial color="#3a2818" />
      </mesh>
        </>
      )}
      {/* Minimal center label (tetap di kode juga saat bingkai Blender tampil) */}
      <Text
        position={[0, 0, 0.002]}
        fontSize={0.08}
        color="#3a2818"
        anchorX="center"
        anchorY="middle"
        maxWidth={w - 0.2}
        textAlign="center"
        lineHeight={1.15}
      >
        DONASIKAN{'\n'}KEKUATAN
      </Text>
    </group>
  );
};

const CertificateWallSide = ({ side, entries }) => {
  // 4 certificates per side, 2 rows × 2 cols, mounted slightly off wall.
  const x =
    side === 'left'
      ? LEFT_WALL_X + PAVILION.wallThickness / 2 + 0.02
      : RIGHT_WALL_X - PAVILION.wallThickness / 2 - 0.02;
  const rotation = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  const positions = [
    // Top-back, top-front, bottom-back, bottom-front
    [x, 4.0, -2.2],
    [x, 4.0, 0.4],
    [x, 2.4, -2.2],
    [x, 2.4, 0.4],
  ];
  return (
    <>
      {positions.map((pos, i) => (
        <Certificate
          key={`cert-${side}-${i}`}
          position={pos}
          rotation={rotation}
          entry={entries[i]}
          index={i}
        />
      ))}
    </>
  );
};

// ============================================================
// Center table + glass bowl + mascot placeholder
// ============================================================

const TableJsx = () => (
  <group position={[0, 0, 1.0]}>
    {/* Tabletop */}
    <mesh position={[0, 1.05, 0]}>
      <townBoxGeometry args={[2.4, 0.1, 1.4]} />
      <meshStandardMaterial color={PALETTE.tableWood} roughness={0.7} />
    </mesh>
    {/* 4 legs */}
    {[
      [-1.05, 0.5, -0.55],
      [1.05, 0.5, -0.55],
      [-1.05, 0.5, 0.55],
      [1.05, 0.5, 0.55],
    ].map((pos, i) => (
      <mesh key={`leg-${i}`} position={pos}>
        <townCylinderGeometry args={[0.06, 0.06, 1.0, 12]} />
        <meshStandardMaterial color={PALETTE.tableLeg} roughness={0.7} />
      </mesh>
    ))}
  </group>
);

const GlassBowl = () => {
  // Glass bowl di atas table — half-sphere dengan transmission material
  // biar kerasa kaca. Slightly off-center kiri biar mascot ada room kanan.
  return (
    <group position={[-0.3, 1.18, 1.0]}>
      <mesh>
        <sphereGeometry args={[0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial
          color={PALETTE.bowlGlass}
          transmission={0.85}
          thickness={0.3}
          roughness={0.1}
          ior={1.3}
          transparent
          opacity={0.85}
        />
      </mesh>
      {/* Bowl rim */}
      <mesh position={[0, 0.005, 0]}>
        <torusGeometry args={[0.32, 0.015, 8, 24]} />
        <meshStandardMaterial color="#c8d0d8" roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  );
};

const PlaceholderMascotJsx = () => {
  // Mascot match design: black silhouette + top hat + bow tie +
  // reddish-pink feet. Standing di samping bowl.
  const baseY = 1.1;
  const pinkFoot = '#e85a78';
  return (
    <group position={[0.4, baseY, 1.0]}>
      {/* Pink feet (visible kaki) — small wedges di base body */}
      <mesh position={[-0.06, 0.02, 0.05]}>
        <townBoxGeometry args={[0.08, 0.04, 0.12]} />
        <meshStandardMaterial color={pinkFoot} roughness={0.5} />
      </mesh>
      <mesh position={[0.06, 0.02, 0.05]}>
        <townBoxGeometry args={[0.08, 0.04, 0.12]} />
        <meshStandardMaterial color={pinkFoot} roughness={0.5} />
      </mesh>
      {/* Body (vertical capsule approximation) */}
      <mesh position={[0, 0.35, 0]}>
        <townCylinderGeometry args={[0.15, 0.18, 0.65, 12]} />
        <meshStandardMaterial color={PALETTE.mascotDark} roughness={0.6} />
      </mesh>
      {/* Bow tie — small horizontal red bow di base neck */}
      <mesh position={[0, 0.7, 0.15]}>
        <townBoxGeometry args={[0.18, 0.06, 0.04]} />
        <meshStandardMaterial color={pinkFoot} roughness={0.5} />
      </mesh>
      {/* Bow tie center knot */}
      <mesh position={[0, 0.7, 0.16]}>
        <townBoxGeometry args={[0.04, 0.06, 0.02]} />
        <meshStandardMaterial color="#a83040" roughness={0.5} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.85, 0]}>
        <sphereGeometry args={[0.15, 16, 12]} />
        <meshStandardMaterial color={PALETTE.mascotDark} roughness={0.6} />
      </mesh>
      {/* Top hat brim */}
      <mesh position={[0, 1.0, 0]}>
        <townCylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
        <meshStandardMaterial color={PALETTE.mascotDark} roughness={0.5} />
      </mesh>
      {/* Top hat cylinder */}
      <mesh position={[0, 1.08, 0]}>
        <townCylinderGeometry args={[0.11, 0.11, 0.16, 16]} />
        <meshStandardMaterial color={PALETTE.mascotDark} roughness={0.5} />
      </mesh>
      {/* Top hat band (subtle pink stripe) */}
      <mesh position={[0, 1.02, 0]}>
        <townCylinderGeometry args={[0.115, 0.115, 0.03, 16]} />
        <meshStandardMaterial color={pinkFoot} roughness={0.5} />
      </mesh>
    </group>
  );
};

// ============================================================
// Floral foreground — instanced bunga warna-warni di perimeter
// ============================================================

// Tulip — cup shape (cone-like) on green stem. Match design: pink/red tulips.
const Tulip = ({ position, color, scale = 1 }) => (
  <group position={position} scale={scale}>
    {/* Stem */}
    <mesh position={[0, 0.18, 0]}>
      <townCylinderGeometry args={[0.018, 0.025, 0.36, 6]} />
      <meshStandardMaterial color="#4a7838" roughness={0.7} />
    </mesh>
    {/* Cup — 3 petals as box-like wedges */}
    <mesh position={[0, 0.42, 0]} rotation={[0, 0, 0]}>
      <coneGeometry args={[0.11, 0.22, 6]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
    {/* Leaf at base */}
    <mesh position={[0.08, 0.16, 0]} rotation={[0, 0, 0.4]}>
      <townBoxGeometry args={[0.04, 0.18, 0.02]} />
      <meshStandardMaterial color="#4a7838" roughness={0.7} />
    </mesh>
  </group>
);

// Daffodil — flat round flower with darker center on stem.
const Daffodil = ({ position, color = '#f4d870', centerColor = '#e89020', scale = 1 }) => (
  <group position={position} scale={scale}>
    {/* Stem */}
    <mesh position={[0, 0.15, 0]}>
      <townCylinderGeometry args={[0.015, 0.022, 0.3, 6]} />
      <meshStandardMaterial color="#4a7838" roughness={0.7} />
    </mesh>
    {/* Petals — 5 flat ovals around center */}
    {[0, 1, 2, 3, 4].map((i) => {
      const angle = (i / 5) * Math.PI * 2;
      const x = Math.cos(angle) * 0.09;
      const z = Math.sin(angle) * 0.09;
      return (
        <mesh
          key={`pet-${i}`}
          position={[x, 0.33, z]}
          rotation={[Math.PI / 2, 0, angle]}
        >
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
      );
    })}
    {/* Darker center */}
    <mesh position={[0, 0.35, 0]}>
      <townCylinderGeometry args={[0.05, 0.05, 0.04, 12]} />
      <meshStandardMaterial color={centerColor} roughness={0.5} />
    </mesh>
  </group>
);

// Round flower — solid color sphere cluster on stem. Different from
// daffodil — used for magenta/blue accent blooms.
const RoundFlower = ({ position, color, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.12, 0]}>
      <townCylinderGeometry args={[0.015, 0.02, 0.24, 6]} />
      <meshStandardMaterial color="#4a7838" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.27, 0]}>
      <sphereGeometry args={[0.1, 12, 8]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.15}
        roughness={0.55}
      />
    </mesh>
    {/* 4 smaller petal bumps around */}
    {[0, 1, 2, 3].map((i) => {
      const angle = (i / 4) * Math.PI * 2;
      const x = Math.cos(angle) * 0.07;
      const z = Math.sin(angle) * 0.07;
      return (
        <mesh key={`b-${i}`} position={[x, 0.27, z]}>
          <sphereGeometry args={[0.05, 8, 6]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      );
    })}
  </group>
);

// Leaf — large stylized leaf shape low on ground. Dark green.
const Leaf = ({ position, color = '#3a6028', scale = 1, rotation = 0 }) => (
  <group position={position} scale={scale} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.08, 0]} rotation={[0.3, 0, 0]}>
      <sphereGeometry args={[0.14, 10, 8]} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  </group>
);

// Dragonfly — small teal silhouette dengan wings. Hover slightly above ground.
const Dragonfly = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    {/* Body */}
    <mesh position={[0, 0.25, 0]}>
      <townCylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
      <meshStandardMaterial color="#2a5050" roughness={0.5} />
    </mesh>
    {/* Wings — 4 flat planes */}
    <mesh position={[0.06, 0.27, 0.04]} rotation={[Math.PI / 2, 0, 0.3]}>
      <planeGeometry args={[0.12, 0.05]} />
      <meshStandardMaterial
        color="#5ac8d8"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh position={[-0.06, 0.27, 0.04]} rotation={[Math.PI / 2, 0, -0.3]}>
      <planeGeometry args={[0.12, 0.05]} />
      <meshStandardMaterial
        color="#5ac8d8"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh position={[0.05, 0.27, -0.05]} rotation={[Math.PI / 2, 0, -0.3]}>
      <planeGeometry args={[0.1, 0.04]} />
      <meshStandardMaterial
        color="#5ac8d8"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh position={[-0.05, 0.27, -0.05]} rotation={[Math.PI / 2, 0, 0.3]}>
      <planeGeometry args={[0.1, 0.04]} />
      <meshStandardMaterial
        color="#5ac8d8"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
      />
    </mesh>
  </group>
);

// FloralBorder — dense varied bunga + daun + dragonfly disepanjang
// perimeter dalam pavilion. Match design pop-art Aikatsu vibe.
const FloralBorderJsx = ({ isMobile }) => {
  // Deterministic mix of variants di perimeter
  const items = useMemo(() => {
    const arr = [];
    const totalCount = isMobile ? 40 : 80;
    const padding = 0.4;
    for (let i = 0; i < totalCount; i++) {
      const zone = i % 4; // 0=back, 1=left, 2=right, 3=front-corners
      const seed = ((i * 41) % 100) / 100;
      const seed2 = ((i * 23 + 7) % 100) / 100;
      let x, z;
      if (zone === 0) {
        // Back wall area — di sepanjang back wall front face
        x = (seed - 0.5) * (PAVILION.width - padding * 2);
        z = BACK_WALL_Z + padding + seed2 * 0.8;
      } else if (zone === 1) {
        // Left wall area
        x = LEFT_WALL_X + padding + seed2 * 0.8;
        z = (seed - 0.5) * (PAVILION.depth - 2.5) - 0.3;
      } else if (zone === 2) {
        // Right wall area
        x = RIGHT_WALL_X - padding - seed2 * 0.8;
        z = (seed - 0.5) * (PAVILION.depth - 2.5) - 0.3;
      } else {
        // Front corners + scatter at pavilion floor edges
        const side = seed > 0.5 ? 1 : -1;
        x = side * (3 + seed2 * 2.5);
        z = 2 + seed2 * 2;
      }
      // Avoid table footprint
      const distFromTable = Math.sqrt(x * x + (z - 1) * (z - 1));
      if (distFromTable < 2.0) continue;
      // Variant pick — weighted distribution: more flowers, fewer dragonflies
      const variantSeed = (i * 17 + 3) % 10;
      let variant;
      if (variantSeed < 3) variant = 'tulip';
      else if (variantSeed < 5) variant = 'daffodil';
      else if (variantSeed < 7) variant = 'round';
      else if (variantSeed < 9) variant = 'leaf';
      else variant = 'dragonfly';
      // Dulu (i * 7) % 7 = 0 untuk semua i, jadi semua bunga merah muda;
      // langkah 3 memakai ketujuh warna (sama dengan aula_isi.py).
      const colorIdx = (i * 3) % FLORAL_COLORS.length;
      const scale = 0.8 + ((i * 11) % 50) / 100; // 0.8-1.3
      arr.push({
        pos: [x, 0, z],
        variant,
        color: FLORAL_COLORS[colorIdx],
        scale,
        rotation: (i * 0.7) % (Math.PI * 2),
        key: `floral-${i}`,
      });
    }
    return arr;
  }, [isMobile]);
  return (
    <>
      {items.map((f) => {
        switch (f.variant) {
          case 'tulip':
            return (
              <Tulip key={f.key} position={f.pos} color={f.color} scale={f.scale} />
            );
          case 'daffodil':
            return <Daffodil key={f.key} position={f.pos} scale={f.scale} />;
          case 'round':
            return (
              <RoundFlower
                key={f.key}
                position={f.pos}
                color={f.color}
                scale={f.scale}
              />
            );
          case 'leaf':
            return (
              <Leaf
                key={f.key}
                position={f.pos}
                scale={f.scale}
                rotation={f.rotation}
              />
            );
          case 'dragonfly':
            return <Dragonfly key={f.key} position={f.pos} scale={f.scale} />;
          default:
            return null;
        }
      })}
    </>
  );
};

const Table = () => (useContext(BakedIsi) ? null : <TableJsx />);
const PlaceholderMascot = () => (useContext(BakedIsi) ? null : <PlaceholderMascotJsx />);
const FloralBorder = (props) => (useContext(BakedIsi) ? null : <FloralBorderJsx {...props} />);

// ============================================================
// Spotlights — 5 warm spots dari top back wall pointing down
// ============================================================

// Lima lampu sorot di atas dinding belakang, menyapu dinding dari atas
// ke bawah seperti kerucut terang di desain venue. Intensitas dalam
// candela (three r184): dulu 1,4 cd dengan decay 1,5, jadi di jarak 5 m
// cahayanya nyaris nol. Target harus ada di scene supaya matrixWorld-nya
// ikut diperbarui (dulu tidak dipasang, kelimanya menyorot titik asal).
const SPOT = {
  y: PAVILION.height + 0.4,
  z: BACK_WALL_Z + 0.8,
  targetZ: BACK_WALL_Z + 0.1,
  angle: 0.36,
};

// Berkas cahaya yang tampak di udara: kerucut terbuka, aditif, memudar
// ke tepi (menurut sudut pandang) dan ke bawah. Bagian yang menembus
// dinding tertutup depth test, jadi cuma sisi ruangan yang terlihat.
const BEAM_VERT = /* glsl */ `
  uniform float uLength;
  varying float vT;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  void main() {
    vT = -position.y / uLength;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;
const BEAM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vT;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  void main() {
    float facing = abs(dot(normalize(vNormalV), normalize(-vViewPos)));
    float along = smoothstep(0.0, 0.1, vT) * (1.0 - smoothstep(0.6, 1.0, vT));
    float a = uOpacity * pow(facing, 1.5) * along * (1.0 - 0.5 * vT);
    gl_FragColor = vec4(uColor, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const SpotBeam = ({ from, to, angle }) => {
  const { geometry, material, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const dir = new THREE.Vector3(...to).sub(start);
    const length = dir.length();
    const g = new THREE.ConeGeometry(Math.tan(angle) * length * 0.82, length, 28, 1, true);
    g.translate(0, -length / 2, 0); // puncak kerucut di titik lampu
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(PALETTE.spotlightWarm) },
        uOpacity: { value: 0.075 },
        uLength: { value: length },
      },
      vertexShader: BEAM_VERT,
      fragmentShader: BEAM_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      dir.normalize(),
    );
    return { geometry: g, material: m, quaternion: q };
  }, [from, to, angle]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      position={from}
      quaternion={quaternion}
      geometry={geometry}
      material={material}
      renderOrder={2}
      userData={{ noShadow: true }}
    />
  );
};

const AulaSpot = ({ x }) => {
  const from = useMemo(() => [x, SPOT.y, SPOT.z], [x]);
  const to = useMemo(() => [x, 0, SPOT.targetZ], [x]);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...to);
    return o;
  }, [to]);
  return (
    <>
      <primitive object={target} />
      <spotLight
        position={from}
        target={target}
        intensity={26}
        color={PALETTE.spotlightWarm}
        angle={SPOT.angle}
        penumbra={0.65}
        decay={2}
        castShadow={false}
      />
      <SpotBeam from={from} to={to} angle={SPOT.angle} />
    </>
  );
};

const Spotlights = () => (
  <>
    {[-4, -2, 0, 2, 4].map((x) => (
      <AulaSpot key={`spot-${x}`} x={x} />
    ))}
  </>
);

// ============================================================
// Scene composition
// ============================================================

const SceneLights = () => (
  <>
    {/* Soft ambient (low-key fill); sedikit diturunkan supaya kerucut
        lampu sorot di dinding terbaca seperti di desain venue. */}
    <ambientLight intensity={0.32} color="#e8e0d8" />
    {/* Hemisphere — natural top-to-bottom shading */}
    <hemisphereLight
      color="#fff5e8"
      groundColor="#5a4838"
      intensity={0.35}
    />
    {/* Key directional fill from above-front (camera side) */}
    <directionalLight
      position={[3, 8, 6]}
      intensity={0.5}
      color="#fff0d8"
    />
  </>
);

// Lantai + dinding JSX lama, cadangan kalau cangkang Blender gagal dimuat.
const legacyShell = (
  <>
    <Floor />
    <BackWall />
    <SideWall side="left" />
    <SideWall side="right" />
  </>
);
// Dicek di r6 (desktop, ACES + eksposur 1,25): 0,6 menyamakan nada lama.
const AULA_SHELL_BRIGHTNESS = 0.6;

/**
 * Isi Aula dari Blender (scripts/blender/aula_isi.py, cahaya dipanggang
 * dengan lampu yang sama seperti cangkang): sticky notes, bingkai
 * sertifikat, meja + alas tudung kaca, maskot bertopi, dan taman bunga.
 * Saat modelnya tampil, komponen JSX di atas tidak menggambar badannya;
 * yang tetap dari kode: tulisan judul dan sertifikat, tudung kaca, lampu
 * sorot dan berkasnya. Gagal dimuat = versi JSX seperti dulu.
 */
const BakedIsi = createContext(false);

const IsiModel = ({ onReady }) => {
  useEffect(() => {
    onReady(true);
    return () => onReady(false);
  }, [onReady]);
  return (
    <>
      <BakedShell name="aula-isi" mesh="Isi" brightness={AULA_SHELL_BRIGHTNESS} />
      <BakedShell name="aula-isi" mesh="Bunga" brightness={AULA_SHELL_BRIGHTNESS} />
    </>
  );
};

const ORBIT_TARGET = [0, 3, 0];

const Scene = ({ isMobile, notes, onNote, onCert }) => {
  // Pull 8 entries untuk certificate walls (4 left + 4 right).
  const certEntries = useMemo(() => KEBAIKAN_ENTRIES.slice(0, 8), []);
  const visitTurn = useRef(0);
  const pelukis = useCallback(() => pelukisLines(countNotes()), []);
  const pengunjung = useCallback(() => pengunjungLines(visitTurn.current), []);
  const topi = useCallback(() => topiLines(countNotes()), []);
  const nextVisit = useCallback(() => {
    visitTurn.current += 1;
  }, []);
  const [isiReady, setIsiReady] = useState(false);
  const controlsRef = useRef(null);
  const camera = useThree((st) => st.camera);

  // Dev: window.__aulaCam([x, y, z], [tx, ty, tz]) membingkai kamera
  // (tanpa batas orbit) untuk membandingkan model.
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__aulaCam = (pos, target = ORBIT_TARGET) => {
      const c = controlsRef.current;
      if (c) {
        c.minDistance = 0.3;
        c.maxDistance = 60;
        c.minPolarAngle = 0;
        c.maxPolarAngle = Math.PI;
        c.minAzimuthAngle = -Infinity;
        c.maxAzimuthAngle = Infinity;
        c.target.set(...target);
      }
      camera.position.set(...pos);
      camera.lookAt(...target);
      c?.update();
    };
    return () => {
      delete window.__aulaCam;
    };
  }, [camera]);

  return (
    <BakedIsi.Provider value={isiReady}>
      <SceneLights />
      <Spotlights />
      {/* Cangkang Blender (scripts/blender/aula.py) dengan cahaya sorot
          terpanggang; lantai + dinding JSX lama jadi cadangan. */}
      <ModelBoundary name="Aula" fallback={legacyShell}>
        <Suspense fallback={legacyShell}>
          <BakedShell name="aula" brightness={AULA_SHELL_BRIGHTNESS} />
        </Suspense>
      </ModelBoundary>
      <ModelBoundary name="Isi Aula" fallback={null}>
        <Suspense fallback={null}>
          <IsiModel onReady={setIsiReady} />
        </Suspense>
      </ModelBoundary>
      <HeadingText />
      <StickyNoteGrid />
      <CertificateWallSide side="left" entries={certEntries.slice(0, 4)} />
      <CertificateWallSide side="right" entries={certEntries.slice(4, 8)} />
      <Table />
      <GlassBowl />
      <PlaceholderMascot />
      <FloralBorder isMobile={isMobile} />
      <DindingInteraktif notes={notes} entries={certEntries} onNote={onNote} onCert={onCert} />
      <AulaWarga name="Pelukis Helismiley" spec={PELUKIS} at={[-2.7, -3.15]} face={[0.4, 0.6]} height={1.68} idle="read" lines={pelukis} />
      <AulaWarga
        name="Pengunjung tetap"
        spec={PENGUNJUNG}
        at={[4.35, -0.9]}
        face={[6, -0.9]}
        height={1.56}
        idle="behind"
        lines={pengunjung}
        onDone={nextVisit}
      />
      {/* Maskot meja tengah (badannya dari model Blender / PlaceholderMascot). */}
      <AulaWarga name="Si Topi" at={[0.4, 1.0]} face={[0.4, 6]} base={1.1} height={1.2} radius={0.22} lines={topi} />
      <OrbitControls
        ref={controlsRef}
        target={ORBIT_TARGET}
        enablePan={false}
        enableZoom
        minDistance={6}
        maxDistance={isMobile ? 18 : 14}
        minPolarAngle={Math.PI / 3.5}
        maxPolarAngle={Math.PI / 2.05}
        minAzimuthAngle={-Math.PI / 3}
        maxAzimuthAngle={Math.PI / 3}
        enableDamping
      />
    </BakedIsi.Provider>
  );
};

// ============================================================
// HTML overlays
// ============================================================

const Header = () => (
  <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex items-center justify-between gap-2 px-3 pt-20 md:px-6 md:pt-24 pb-4 md:pb-5">
    <div className="pointer-events-auto shrink-0">
      <Link
        to="/armeniacaTown/peta"
        className="text-white/55 hover:text-white/85 text-[10px] md:text-xs tracking-[0.15em] md:tracking-[0.2em] uppercase transition"
      >
        ← Peta Kota
      </Link>
    </div>
    <div className="text-center min-w-0 flex-1">
      <div className="text-white/45 text-[10px] md:text-[10px] uppercase tracking-[0.35em] md:tracking-[0.3em] mb-0.5">
        ArmeniacaTown
      </div>
      <div
        className="text-white/85 text-[12px] md:text-sm tracking-wide truncate"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        Aula
        <span className="hidden sm:inline"> — Virtual Companion FX Sudirman</span>
      </div>
    </div>
    <div className="w-10 sm:w-9 shrink-0" aria-hidden />
  </div>
);

const FooterHint = () => (
  <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-10 max-w-[min(92vw,480px)]">
    <div className="px-4 py-2 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 shadow-lg">
      <p
        className="text-white/70 text-xs sm:text-[11px] italic text-center tracking-wide"
        style={{ fontFamily: '"Fraunces Variable", serif' }}
      >
        Klik kertas tempel untuk menulis · sapa warga · klik sertifikat
      </p>
    </div>
  </div>
);

const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-[#1f1a18] text-white/55 text-sm">
    Memuat aula...
  </div>
);

// ============================================================
// Page
// ============================================================

const TamanAulaPage = () => {
  const isMobile = useIsTouchDevice();
  const notesState = useSyncExternalStore(subscribeNotes, getNotes);
  const [panel, setPanel] = useState(null); // { kind: 'note', cell } | { kind: 'cert', entry }
  const closePanel = useCallback(() => setPanel(null), []);
  const onNote = useCallback((cell) => setPanel({ kind: 'note', cell }), []);
  const onCert = useCallback((entry) => setPanel({ kind: 'cert', entry }), []);
  return (
    <>
      <Seo {...PAGES.townR6} />
      <RotateRecommendation />
      <div className="relative w-full h-[100dvh] bg-[#1f1a18] overflow-hidden select-none">
        <Suspense fallback={<SceneFallback />}>
          <Canvas
            camera={{ fov: 42, position: [0, 4.5, 12] }}
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
            onCreated={({ gl }) => {
              gl.toneMappingExposure = 1.25;
            }}
          >
            {/* Revamp: bayangan lembut otomatis (desktop). */}
            {!isMobile && <RoomShadows intensity={0.5} maxCasterSize={3} />}
            <Scene isMobile={isMobile} notes={notesState.notes} onNote={onNote} onCert={onCert} />
            {!isMobile && (
              <EffectComposer multisampling={4}>
                {/* Revamp: AO kontak supaya benda menapak. */}
                <N8AO halfRes aoRadius={0.8} distanceFalloff={0.9} intensity={1.5} color="#2a2018" />
                <Bloom
                  intensity={0.35}
                  luminanceThreshold={0.82}
                  luminanceSmoothing={0.4}
                  mipmapBlur
                />
                <Vignette eskil={false} offset={0.3} darkness={0.6} />
                <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              </EffectComposer>
            )}
            {import.meta.env.DEV && <Stats />}
          </Canvas>
        </Suspense>
        <Header />
        <FooterHint />
        {panel?.kind === 'note' && (
          <NotePanel
            key={panel.cell}
            cell={panel.cell}
            note={notesState.notes[panel.cell]}
            color={noteColor(panel.cell)}
            onSave={(cell, text) => {
              writeNote(cell, text);
              closePanel();
            }}
            onRemove={(cell) => {
              removeNote(cell);
              closePanel();
            }}
            onClose={closePanel}
          />
        )}
        {panel?.kind === 'cert' && <CertPanel entry={panel.entry} onClose={closePanel} />}
      </div>
    </>
  );
};

export default TamanAulaPage;
