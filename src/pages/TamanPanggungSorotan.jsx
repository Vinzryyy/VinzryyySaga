/**
 * Taman Kebaikan — Petak R5: Panggung Terbuka — Sorotan Kebaikan.
 *
 * 3D pameran sederhana — Three.js / R3F. Gallery U-shape (back wall +
 * 2 side walls) dgn poster donasi mounted di walls, bench viewing
 * tengah, pedestal welcome plaque. Click poster → DonationOverlay HTML
 * modal dgn detail + photo gallery + ProofLightbox.
 *
 * Konten arsip donasi pull dari data/galeriKebaikan.js. Tiap entry =
 * satu poster mounted di wall. Layout WALL_POSITIONS prioritize back-
 * center buat single entry, spread ke sides + back-left/right ke depan.
 *
 * State: prop `restored` dari TamanR5RouteChooser di App.jsx.
 *   locked   (count < 4500)         — chooser redirect ke peta
 *   drought  (4500 ≤ count < 6500)  — track lights dim, no sconces,
 *                                     poster muted, no rug, no mist
 *   restored (count ≥ 6500)         — track lights flicker warm, wall
 *                                     sconces lit, area rug visible,
 *                                     floor mist subtle, poster glow
 */

import React, { Suspense, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Stats } from '@react-three/drei';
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
import AmbientAudio from '../components/taman/AmbientAudio';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import TownPageFade from '../components/taman/TownPageFade';
import PetakQuickNav from '../components/taman/PetakQuickNav';
import { useIsMobile } from '../hooks/useMediaQuery';
import {
  KEBAIKAN_CATEGORIES,
  KEBAIKAN_ENTRIES,
  formatRupiah,
} from '../data/galeriKebaikan';
import '../components/taman/look/townShaders';
import '../components/taman/kit/register';
import RoomShadows from '../components/taman/kit/RoomShadows';
import { BakedShell, ModelBoundary } from '../components/taman/peta/BakedModel';
import { BakedPropsProvider, useBakedProps } from '../components/taman/kit/BakedProps';
import WargaBicara, { JedaPutarSaatBicara } from '../components/taman/kit/WargaBicara';
import { loadShowLog, musisiLines, penontonLines, veteranLines } from '../components/taman/panggung/wargaPanggung';

// Warga r5 (spec musisi sama dengan di Peta, ReturningResidents.jsx).
const MUSISI = {
  body: 'medium',
  outfit: 'happi',
  top: '#2f4f7a',
  bottom: '#2e2a2a',
  collar: '#f2ece0',
  obi: '#c8423a',
  gear: ['case', 'headband'],
  skin: '#e0c0a0',
  hair: '#2a1f1a',
  hairStyle: 'pony',
  hairPin: '#c8423a',
};
const PENONTON_LAMA = {
  body: 'elder',
  outfit: 'shirt',
  top: '#3f5a52',
  bottom: '#3a3430',
  gear: ['glasses'],
  skin: '#d8b89a',
  hair: '#c8c0b8',
  hairStyle: 'cropped',
};
const PENONTON_BARU = {
  body: 'short',
  outfit: 'shirt',
  top: '#e88aa0',
  bottom: '#3e4a5e',
  gear: ['scarf'],
  scarf: '#f4efe4',
  skin: '#e8c8a8',
  hair: '#2a1f1a',
  hairStyle: 'twin',
};
// Dudukan kursi beludru Blender (sorotan_isi.py theatre_chair): ~0,47 m.
// Kursi di x = ±(0,72 + k·langkah) per baris, sama dengan seats().
const SEAT_TOP = 0.47;

/** Musisi selalu ada; dua penonton baru duduk setelah panggung pulih. */
const WargaPanggung = ({ restored }) => {
  const shows = useRef([]);
  useEffect(() => {
    let live = true;
    loadShowLog().then((list) => {
      if (live) shows.current = list;
    });
    return () => {
      live = false;
    };
  }, []);
  const musisi = useCallback(() => musisiLines(restored, shows.current), [restored]);
  const lama = useCallback(() => veteranLines(shows.current), []);
  const baru = useCallback(() => penontonLines(shows.current), []);
  return (
    <>
      <WargaBicara name="Musisi orkes" spec={MUSISI} at={[-4.4, -2.5]} face={[0, 3]} height={1.62} idle="behind" lines={musisi} />
      {restored && (
        <>
          <WargaBicara name="Penonton lama" spec={PENONTON_LAMA} at={[-0.72, -0.2]} face={[-0.72, -10]} height={1.56} idle="sit" seat={SEAT_TOP} lines={lama} />
          <WargaBicara name="Penonton baru" spec={PENONTON_BARU} at={[2.46, 1.1]} face={[2.46, -10]} height={1.48} idle="sit" seat={SEAT_TOP} lines={baru} />
        </>
      )}
    </>
  );
};

// ============================================================
// Constants & helpers
// ============================================================

const lerp = (a, b, t) => a + (b - a) * t;

// Gallery layout — U-shape opening toward +z (viewer side). Bigger
// environment: pameran khusus di left + right walls, back wall jadi
// pure panggung backdrop, audience kursi mengisi center floor.
const GALLERY_W = 14;
const GALLERY_D = 10;
const WALL_H = 5.5;
const BACK_WALL_Z = -5;
const SIDE_WALL_X = 7;
const TRACK_BEAM_Y = 5;

const ORBIT_TARGET = [0, 2.5, -1.5];
const CAMERA_START = [0, 14, 4];
const CAMERA_END = [0, 4, 10];
const FLY_IN_DURATION = 2.6;

// Posters mounted di SIDE walls only — back wall jadi panggung backdrop
// murni. 6 slot prioritas: left-back, left-mid, left-front, right-back,
// right-mid, right-front. Single entry → left-back (slot 0).
const WALL_POSITIONS = [
  { x: -SIDE_WALL_X + 0.13, y: 2.7, z: -2.5, ry: Math.PI / 2 },   // left-back
  { x: -SIDE_WALL_X + 0.13, y: 2.7, z: 0,    ry: Math.PI / 2 },   // left-mid
  { x: -SIDE_WALL_X + 0.13, y: 2.7, z: 2.5,  ry: Math.PI / 2 },   // left-front
  { x: SIDE_WALL_X - 0.13,  y: 2.7, z: -2.5, ry: -Math.PI / 2 },  // right-back
  { x: SIDE_WALL_X - 0.13,  y: 2.7, z: 0,    ry: -Math.PI / 2 },  // right-mid
  { x: SIDE_WALL_X - 0.13,  y: 2.7, z: 2.5,  ry: -Math.PI / 2 },  // right-front
];

const formatDate = (iso) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

// ============================================================
// 3D Components
// ============================================================

// NightSky — dome background dgn stars subtle (gallery semi-open,
// langit visible above walls). Plus exponential fog supaya floor
// edge ngeblend mulus ke sky color (gak ada visible cutoff).
const NightSky = ({ restored }) => (
  <>
    <fog
      attach="fog"
      args={[restored ? '#1f1208' : '#150f0a', 18, 55]}
    />
    <mesh>
      <sphereGeometry args={[60, 32, 16]} />
      <meshBasicMaterial color={restored ? '#1a0e08' : '#0a0608'} side={THREE.BackSide} />
    </mesh>
    {Array.from({ length: 60 }).map((_, i) => {
      const angle = (i / 60) * Math.PI * 2 + ((i * 17) % 11) * 0.04;
      const dist = 40 + ((i * 23) % 13) * 0.6;
      const y = 8 + ((i * 31) % 41) * 0.5;
      const size = ((i * 13) % 5) * 0.02 + 0.06;
      return (
        <mesh
          key={`star-${i}`}
          position={[Math.cos(angle) * dist, y, Math.sin(angle) * dist]}
        >
          <sphereGeometry args={[size, 4, 4]} />
          <meshBasicMaterial color="#f4e8c8" toneMapped={false} />
        </mesh>
      );
    })}
  </>
);

// ExhibitionFloor — rectangular gallery floor dgn plank lines + area
// rug viewing zone (restored).
const ExhibitionFloor = ({ restored }) => (
  <>
    {/* Outer terrain — circular base mirror peta (round map), jauh
        ke luar, gak floating di angkasa. */}
    <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[40, 48]} />
      <meshStandardMaterial
        color={restored ? '#3a2818' : '#2a1810'}
        roughness={1}
      />
    </mesh>
    {/* Plaza apron — circular medium-size warm floor surrounding
        gallery. Round, kayak di peta. */}
    <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[15, 48]} />
      <meshStandardMaterial
        color={restored ? '#7a5430' : '#4a3020'}
        roughness={1}
      />
    </mesh>
    {/* Plaza apron border ring — subtle decorative outline */}
    <mesh position={[0, -0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[14.7, 15, 48]} />
      <meshStandardMaterial
        color={restored ? '#4a3020' : '#2a1810'}
        roughness={1}
      />
    </mesh>
    {/* Center aisle runner removed — Hanamichi (raised wooden
        walkway, kabuki-style) replaces it. */}
  </>
);

// Lantai kayu utama galeri (dipisah dari ExhibitionFloor supaya bisa
// diganti cangkang Blender di keadaan pulih; lingkaran plaza tetap).
const ExhibitionMainFloor = ({ restored }) => (
  <>
    {/* Main gallery floor — wood */}
    <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[20, 16]} />
      <meshStandardMaterial
        color={restored ? '#a87848' : '#7a5840'}
        roughness={0.85}
      />
    </mesh>
    {[-8, -6, -4, -2, 0, 2, 4, 6, 8].map((x, i) => (
      <mesh
        key={`plank-${i}`}
        position={[x, -0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[0.03, 16]} />
        <meshStandardMaterial
          color={restored ? '#5a3a20' : '#1a0a04'}
          roughness={1}
        />
      </mesh>
    ))}
  </>
);

// GalleryWalls — 3 walls U-shape (back + 2 sides). Restored: cream
// warm plaster + gold crown + dark wood baseboard. Drought: dark muted.
const GalleryWalls = ({ restored }) => {
  const wallColor = restored ? '#e4cfa8' : '#8a6850';
  const wallEmissive = restored ? '#a87848' : '#3a2418';
  const wallEmI = restored ? 0.06 : 0.05;
  const trimColor = restored ? '#3a2418' : '#2a1810';
  const crownColor = restored ? '#d4a848' : '#3a2418';
  const accentStripColor = restored ? '#8a1818' : null;
  return (
    <>
      {/* Back wall */}
      <mesh position={[0, WALL_H / 2, BACK_WALL_Z]}>
        <townBoxGeometry args={[GALLERY_W, WALL_H, 0.25]} />
        <meshStandardMaterial
          color={wallColor}
          emissive={wallEmissive}
          emissiveIntensity={wallEmI}
          roughness={0.95}
        />
      </mesh>
      {/* Left wall */}
      <mesh position={[-SIDE_WALL_X, WALL_H / 2, -0.5]} rotation={[0, Math.PI / 2, 0]}>
        <townBoxGeometry args={[GALLERY_D - 1, WALL_H, 0.25]} />
        <meshStandardMaterial
          color={wallColor}
          emissive={wallEmissive}
          emissiveIntensity={wallEmI}
          roughness={0.95}
        />
      </mesh>
      {/* Right wall */}
      <mesh position={[SIDE_WALL_X, WALL_H / 2, -0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <townBoxGeometry args={[GALLERY_D - 1, WALL_H, 0.25]} />
        <meshStandardMaterial
          color={wallColor}
          emissive={wallEmissive}
          emissiveIntensity={wallEmI}
          roughness={0.95}
        />
      </mesh>
      {/* Wainscoting accent strip — horizontal deep red stripe di mid-low
          wall, mirror Victorian gallery aesthetic. Restored only. */}
      {restored && accentStripColor && (
        <>
          <mesh position={[0, 0.7, BACK_WALL_Z + 0.13]}>
            <townBoxGeometry args={[GALLERY_W, 0.08, 0.04]} />
            <meshStandardMaterial
              color={accentStripColor}
              emissive="#3a0c0c"
              emissiveIntensity={0.15}
              roughness={0.85}
            />
          </mesh>
          <mesh
            position={[-SIDE_WALL_X + 0.13, 0.7, -0.5]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <townBoxGeometry args={[GALLERY_D - 1, 0.08, 0.04]} />
            <meshStandardMaterial
              color={accentStripColor}
              emissive="#3a0c0c"
              emissiveIntensity={0.15}
              roughness={0.85}
            />
          </mesh>
          <mesh
            position={[SIDE_WALL_X - 0.13, 0.7, -0.5]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <townBoxGeometry args={[GALLERY_D - 1, 0.08, 0.04]} />
            <meshStandardMaterial
              color={accentStripColor}
              emissive="#3a0c0c"
              emissiveIntensity={0.15}
              roughness={0.85}
            />
          </mesh>
        </>
      )}
      {/* Baseboard trim */}
      {restored && (
        <>
          <mesh position={[0, 0.12, BACK_WALL_Z + 0.13]}>
            <townBoxGeometry args={[GALLERY_W, 0.22, 0.04]} />
            <meshStandardMaterial color={trimColor} roughness={0.9} />
          </mesh>
          <mesh
            position={[-SIDE_WALL_X + 0.13, 0.12, -0.5]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <townBoxGeometry args={[GALLERY_D - 1, 0.22, 0.04]} />
            <meshStandardMaterial color={trimColor} roughness={0.9} />
          </mesh>
          <mesh
            position={[SIDE_WALL_X - 0.13, 0.12, -0.5]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <townBoxGeometry args={[GALLERY_D - 1, 0.22, 0.04]} />
            <meshStandardMaterial color={trimColor} roughness={0.9} />
          </mesh>
        </>
      )}
      {/* Crown molding — gold strip di top of walls, restored only */}
      {restored && (
        <>
          <mesh position={[0, WALL_H - 0.15, BACK_WALL_Z + 0.13]}>
            <townBoxGeometry args={[GALLERY_W, 0.18, 0.05]} />
            <meshStandardMaterial
              color={crownColor}
              emissive="#7a5818"
              emissiveIntensity={0.3}
              roughness={0.5}
              metalness={0.5}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[-SIDE_WALL_X + 0.13, WALL_H - 0.15, -0.5]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <townBoxGeometry args={[GALLERY_D - 1, 0.18, 0.05]} />
            <meshStandardMaterial
              color={crownColor}
              emissive="#7a5818"
              emissiveIntensity={0.3}
              roughness={0.5}
              metalness={0.5}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[SIDE_WALL_X - 0.13, WALL_H - 0.15, -0.5]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <townBoxGeometry args={[GALLERY_D - 1, 0.18, 0.05]} />
            <meshStandardMaterial
              color={crownColor}
              emissive="#7a5818"
              emissiveIntensity={0.3}
              roughness={0.5}
              metalness={0.5}
              toneMapped={false}
            />
          </mesh>
        </>
      )}
    </>
  );
};

// AudienceKursi — 2 rows × 5 kursi facing panggung, mengisi tempat
// kosong di tengah floor antara dais dan back of audience. Restored:
// cushion velvet merah. Drought: tanpa cushion.
const AudienceKursi = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  // Row positions di z (closer to stage di z lebih negatif). 6 kursi
  // per row split 3+3 dgn center aisle gap 0.6 (mirror real theater).
  const rows = [
    { z: -1.5, spread: 3.6 },
    { z: -0.2, spread: 3.9 },
    { z: 1.1, spread: 4.2 },
  ];
  const SEATS_PER_ROW = 6;
  const AISLE_GAP = 0.6;
  return (
    <>
      {rows.flatMap((row, rowIdx) =>
        Array.from({ length: SEATS_PER_ROW }).map((_, i) => {
          const halfCount = SEATS_PER_ROW / 2;
          const isLeft = i < halfCount;
          const halfIdx = isLeft ? i : i - halfCount;
          const halfWidth = row.spread - AISLE_GAP / 2;
          const halfStep = halfWidth / (halfCount - 1);
          // Left: x = -spread to -aisleGap/2
          // Right: x = +aisleGap/2 to +spread
          const x = isLeft
            ? -row.spread + halfIdx * halfStep
            : AISLE_GAP / 2 + halfIdx * halfStep;
          // Drought: ~30% kursi knocked over (rebah/miring). Pattern
          // deterministic via (i + rowIdx) modulo.
          const seedKey = i + rowIdx * 6;
          const knockedOver =
            !restored && (seedKey % 5 === 0 || seedKey % 7 === 0);
          const heavilyTilted = !restored && seedKey % 9 === 0;
          const tiltX = knockedOver ? Math.PI / 2 - 0.3 : 0;
          const tiltZ = knockedOver
            ? (seedKey % 2 === 0 ? 0.3 : -0.4)
            : heavilyTilted
            ? 0.35
            : !restored && seedKey % 4 === 0
            ? 0.1
            : 0;
          const kursiY = knockedOver ? 0.08 : 0.2;
          return (
            <group
              key={`kursi-${rowIdx}-${i}`}
              position={[x, kursiY, row.z]}
              rotation={[tiltX, 0, tiltZ]}
            >
              {/* Seat slab */}
              <mesh>
                <townBoxGeometry args={[0.48, 0.16, 0.46]} />
                <meshStandardMaterial
                  color={restored ? '#6a5040' : '#4a3a2c'}
                  roughness={1}
                />
              </mesh>
              {/* Back rest — di +z (sisi viewer) supaya kursi menghadap
                  panggung di -z. Sebelumnya kebalik. */}
              <mesh position={[0, 0.38, 0.2]}>
                <townBoxGeometry args={[0.48, 0.55, 0.06]} />
                <meshStandardMaterial
                  color={restored ? '#5a4030' : '#3a2c20'}
                  roughness={1}
                />
              </mesh>
              {/* Cushion restored only — small fabric pad */}
              {restored && (
                <mesh position={[0, 0.11, 0]}>
                  <townBoxGeometry args={[0.42, 0.06, 0.38]} />
                  <meshStandardMaterial
                    color="#9a3838"
                    emissive="#3a1818"
                    emissiveIntensity={0.12}
                    roughness={0.85}
                  />
                </mesh>
              )}
            </group>
          );
        }),
      )}
    </>
  );
};

const ViewingBench = (props) => (useContext(BakedIsi) ? null : <ViewingBenchJsx {...props} />);

// ViewingBench — long bench di back of audience area, untuk viewer
// yang mau duduk sambil overview panggung + posters. Position param
// supaya bisa di-instance multiple kali di row beda.
const ViewingBenchJsx = ({ restored, z = 2.8, showBooks = true }) => (
  <group position={[0, 0, z]}>
    {/* Seat slab — lebih panjang biar fit bigger env */}
    <mesh position={[0, 0.4, 0]}>
      <townBoxGeometry args={[3, 0.12, 0.55]} />
      <meshStandardMaterial
        color={restored ? '#6a4830' : '#3a2818'}
        roughness={0.9}
      />
    </mesh>
    {/* Legs */}
    {[-1.3, 0, 1.3].map((x, i) => (
      <mesh key={`leg-${i}`} position={[x, 0.2, 0]}>
        <townBoxGeometry args={[0.18, 0.4, 0.45]} />
        <meshStandardMaterial
          color={restored ? '#5a3a20' : '#2a1810'}
          roughness={0.95}
        />
      </mesh>
    ))}
    {/* Plank line on seat — visual detail */}
    <mesh position={[0, 0.466, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3, 0.02]} />
      <meshStandardMaterial color="#1a0e08" roughness={1} />
    </mesh>
    {/* Programmes — stack of small books left on bench, restored only.
        Narrative "ada pengunjung yang baru aja keluar". showBooks
        prop biar bench kedua gak ikut nampilin books. */}
    {restored && showBooks && (
      <group position={[-1.1, 0.46, 0]}>
        {/* Book 1 — bottom */}
        <mesh position={[0, 0.025, 0]} rotation={[0, 0.15, 0]}>
          <townBoxGeometry args={[0.22, 0.05, 0.18]} />
          <meshStandardMaterial color="#a83838" roughness={0.85} />
        </mesh>
        {/* Book 2 — middle */}
        <mesh position={[0.02, 0.075, 0.01]} rotation={[0, -0.1, 0]}>
          <townBoxGeometry args={[0.22, 0.05, 0.18]} />
          <meshStandardMaterial color="#3a2818" roughness={0.85} />
        </mesh>
        {/* Book 3 — top, slightly askew */}
        <mesh position={[-0.03, 0.125, -0.02]} rotation={[0, 0.3, 0]}>
          <townBoxGeometry args={[0.22, 0.04, 0.18]} />
          <meshStandardMaterial
            color="#d4a848"
            emissive="#7a5818"
            emissiveIntensity={0.15}
            roughness={0.6}
            metalness={0.2}
          />
        </mesh>
      </group>
    )}
  </group>
);

// CeilingTrackLights — horizontal beam dgn 4 small downlights pointing
// ke posters di back wall. Restored: warm flicker + point lights.
// Drought: dim center light only.
const CeilingTrackLights = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const matRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.65 + Math.sin(t * 0.5 + i * 0.4) * 0.1;
    }
  });
  const positions = restored ? [-2.4, -0.8, 0.8, 2.4] : [0];
  const trackZ = BACK_WALL_Z + 2.2; // overhead di front of dais
  if (baked) {
    // Rel, kaleng dan lensa ada di model Blender; cahayanya tetap di sini.
    return positions.map((x) => (
      <pointLight
        key={`track-light-${x}`}
        position={[x, TRACK_BEAM_Y - 0.36, trackZ - 0.4]}
        color="#f4d8a0"
        intensity={0.6}
        distance={5}
        decay={2}
      />
    ));
  }
  return (
    <>
      {/* Track beam — horizontal di atas panggung dais area */}
      <mesh position={[0, TRACK_BEAM_Y, trackZ]}>
        <townBoxGeometry args={[GALLERY_W - 2, 0.1, 0.12]} />
        <meshStandardMaterial color="#2a1810" roughness={0.9} />
      </mesh>
      {/* Track mounts (2 brackets ke ceiling) */}
      {[-5, 5].map((x, i) => (
        <mesh
          key={`bracket-${i}`}
          position={[x, TRACK_BEAM_Y + 0.18, trackZ]}
        >
          <townBoxGeometry args={[0.08, 0.36, 0.08]} />
          <meshStandardMaterial color="#2a1810" roughness={0.95} />
        </mesh>
      ))}
      {/* Downlights mounted on track, angled toward dais */}
      {positions.map((x, i) => (
        <group
          key={`light-${i}`}
          position={[x, TRACK_BEAM_Y - 0.06, trackZ]}
        >
          {/* Stem ke track */}
          <mesh position={[0, 0.04, 0]}>
            <townCylinderGeometry args={[0.02, 0.02, 0.1, 6]} />
            <meshStandardMaterial color="#2a1810" roughness={0.95} />
          </mesh>
          {/* Lamp barrel — angled toward poster di back wall */}
          <group rotation={[-0.85, 0, 0]} position={[0, -0.12, 0]}>
            <mesh>
              <townCylinderGeometry args={[0.1, 0.13, 0.22, 8]} />
              <meshStandardMaterial color="#2a1810" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.1, 12]} />
              <meshStandardMaterial
                ref={(m) => {
                  matRefs.current[i] = m;
                }}
                color={restored ? '#f4d8a0' : '#5a4838'}
                emissive={restored ? '#f4c478' : '#000000'}
                emissiveIntensity={restored ? 0.65 : 0}
                toneMapped={false}
              />
            </mesh>
          </group>
          {restored && (
            <pointLight
              position={[0, -0.3, -0.4]}
              color="#f4d8a0"
              intensity={0.6}
              distance={5}
              decay={2}
            />
          )}
        </group>
      ))}
      {/* Drought center dim ambient — gak ada track light aktif */}
      {!restored && (
        <pointLight
          position={[0, TRACK_BEAM_Y - 0.4, trackZ]}
          color="#a89070"
          intensity={0.35}
          distance={6}
          decay={2}
        />
      )}
    </>
  );
};

// SakeBarrels (komodaru) — stacked ceremonial barrels di plaza. Tradisi
// Jepang: barrel sake didonasi ke kuil/festival. Cocok sama tema
// donasi pameran. Restored: 3 stacked neat. Drought: scattered, 1 tipped.
const SakeBarrels = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  // Position di plaza area, di samping path
  const barrelsRestored = [
    { x: -7.5, y: 0.35, z: 2, rotZ: 0, rotX: 0 },
    { x: -6.7, y: 0.35, z: 2, rotZ: 0, rotX: 0 },
    { x: -7.1, y: 1.0, z: 2, rotZ: 0, rotX: 0 },
  ];
  const barrelsDrought = [
    { x: -7.5, y: 0.35, z: 2, rotZ: 0, rotX: 0 },
    { x: -6.4, y: 0.32, z: 2.6, rotZ: Math.PI / 2 - 0.2, rotX: 0 },
    { x: -5.8, y: 0.3, z: 1.4, rotZ: 0.3, rotX: 0 },
  ];
  const barrels = restored ? barrelsRestored : barrelsDrought;
  return (
    <>
      {barrels.map((b, i) => (
        <group
          key={`barrel-${i}`}
          position={[b.x, b.y, b.z]}
          rotation={[b.rotX, 0, b.rotZ]}
        >
          {/* Barrel body — cylinder dgn straw-wrap top */}
          <mesh>
            <townCylinderGeometry args={[0.32, 0.32, 0.65, 14]} />
            <meshStandardMaterial
              color={restored ? '#e8d4a8' : '#7a6440'}
              roughness={0.9}
            />
          </mesh>
          {/* Top straw cap (komo wrap) */}
          <mesh position={[0, 0.32, 0]}>
            <townCylinderGeometry args={[0.34, 0.32, 0.06, 14]} />
            <meshStandardMaterial
              color={restored ? '#c8a878' : '#5a4828'}
              roughness={1}
            />
          </mesh>
          {/* Bottom straw cap */}
          <mesh position={[0, -0.32, 0]}>
            <townCylinderGeometry args={[0.32, 0.34, 0.06, 14]} />
            <meshStandardMaterial
              color={restored ? '#c8a878' : '#5a4828'}
              roughness={1}
            />
          </mesh>
          {/* 3 binding strips dark horizontal */}
          {[-0.15, 0, 0.15].map((y, j) => (
            <mesh key={`strap-${i}-${j}`} position={[0, y, 0]}>
              <torusGeometry args={[0.325, 0.014, 5, 18]} />
              <meshStandardMaterial color="#3a2418" roughness={0.95} />
            </mesh>
          ))}
          {/* Front label — dark kanji-like rectangle, restored only */}
          {restored && (
            <mesh position={[0, 0, 0.33]}>
              <planeGeometry args={[0.28, 0.32]} />
              <meshStandardMaterial
                color="#3a1818"
                emissive="#1a0808"
                emissiveIntensity={0.1}
                roughness={1}
              />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
};

// TaikoDrum — large Japanese drum di corner dais (performance prop).
// Cylinder horizontal dgn dual face + tension lugs. Restored: on
// wooden stand neat. Drought: tipped over di lantai.
const TaikoDrum = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  const drumPos = restored
    ? { x: 2.4, y: 0.75, z: DAIS_Z - 0.2, rotX: Math.PI / 2, rotZ: 0 }
    : { x: 1.5, y: 0.3, z: DAIS_Z + DAIS_D / 2 + 0.6, rotX: 0, rotZ: 0.3 };
  return (
    <group position={[drumPos.x, drumPos.y, drumPos.z]} rotation={[drumPos.rotX, 0, drumPos.rotZ]}>
      {/* Drum body — large cylinder */}
      <mesh>
        <townCylinderGeometry args={[0.42, 0.42, 0.55, 16]} />
        <meshStandardMaterial
          color={restored ? '#7a3818' : '#3a1810'}
          roughness={0.85}
        />
      </mesh>
      {/* Drum heads — 2 leather faces (emissive cream restored) */}
      <mesh position={[0, 0.29, 0]}>
        <townCylinderGeometry args={[0.42, 0.42, 0.02, 16]} />
        <meshStandardMaterial
          color={restored ? '#e8d4a8' : '#5a4838'}
          roughness={0.85}
        />
      </mesh>
      <mesh position={[0, -0.29, 0]}>
        <townCylinderGeometry args={[0.42, 0.42, 0.02, 16]} />
        <meshStandardMaterial
          color={restored ? '#e8d4a8' : '#5a4838'}
          roughness={0.85}
        />
      </mesh>
      {/* Center hub each face — small dark dot */}
      {[0.3, -0.3].map((y, j) => (
        <mesh key={`hub-${j}`} position={[0, y, 0]}>
          <townCylinderGeometry args={[0.08, 0.08, 0.005, 8]} />
          <meshStandardMaterial color="#3a2418" roughness={1} />
        </mesh>
      ))}
      {/* Tension lugs — 6 small metal studs sekitar circumference */}
      {Array.from({ length: 8 }).map((_, j) => {
        const angle = (j / 8) * Math.PI * 2;
        return (
          <mesh
            key={`lug-${j}`}
            position={[Math.cos(angle) * 0.43, 0, Math.sin(angle) * 0.43]}
          >
            <sphereGeometry args={[0.025, 6, 4]} />
            <meshStandardMaterial
              color={restored ? '#a87830' : '#3a2418'}
              roughness={0.5}
              metalness={restored ? 0.5 : 0.2}
            />
          </mesh>
        );
      })}
      {/* Wooden stand X-shape — restored only (drought drum lying) */}
      {restored && (
        <>
          <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <townBoxGeometry args={[0.08, 0.7, 0.08]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
          <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <townBoxGeometry args={[0.08, 0.7, 0.08]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
        </>
      )}
    </group>
  );
};

// MonBanners — 2 vertical fabric banners hanging dari Torii flanking
// pillars. Indigo blue dgn white center motif/crest.
const MonBanners = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  const banners = [
    { x: -SIDE_WALL_X - 0.4 },
    { x: SIDE_WALL_X + 0.4 },
  ];
  return (
    <>
      {banners.map((b, i) => (
        <group key={`mon-${i}`} position={[b.x, 0, 4.4]}>
          {/* Top mounting rod (horizontal small bar at top) */}
          <mesh position={[0, 3.5, 0]} rotation={[0, 0, Math.PI / 2]}>
            <townCylinderGeometry args={[0.018, 0.018, 0.4, 6]} />
            <meshStandardMaterial color="#3a2418" roughness={0.9} />
          </mesh>
          {/* Banner fabric — tall narrow plane */}
          <mesh position={[0, 1.9, 0]}>
            <planeGeometry args={[0.35, 3]} />
            <meshStandardMaterial
              color={restored ? '#2a3858' : '#1a1c30'}
              emissive={restored ? '#0a1830' : '#000000'}
              emissiveIntensity={restored ? 0.12 : 0}
              roughness={0.95}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Mon crest motif — circle in middle, restored only */}
          {restored && (
            <>
              <mesh position={[0, 2.4, 0.01]}>
                <ringGeometry args={[0.1, 0.13, 16]} />
                <meshStandardMaterial color="#e8d4a8" roughness={0.85} />
              </mesh>
              <mesh position={[0, 2.4, 0.01]}>
                <circleGeometry args={[0.08, 16]} />
                <meshStandardMaterial
                  color="#e8d4a8"
                  emissive="#a87830"
                  emissiveIntensity={0.2}
                  roughness={0.85}
                />
              </mesh>
              {/* Center sun mark — small inner gold dot */}
              <mesh position={[0, 2.4, 0.02]}>
                <circleGeometry args={[0.035, 12]} />
                <meshStandardMaterial
                  color="#d4a848"
                  emissive="#a87830"
                  emissiveIntensity={0.4}
                  roughness={0.5}
                  metalness={0.4}
                  toneMapped={false}
                />
              </mesh>
            </>
          )}
          {/* Bottom weight bar — kasih banner lurus jatuh */}
          <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
            <townCylinderGeometry args={[0.022, 0.022, 0.36, 6]} />
            <meshStandardMaterial color="#3a2418" roughness={0.9} />
          </mesh>
          {/* Drought tatter — 2 fabric strips lepas */}
          {!restored && (
            <>
              <mesh
                position={[0.18, 1.4, 0.02]}
                rotation={[0, 0, -0.4]}
              >
                <planeGeometry args={[0.18, 0.8]} />
                <meshStandardMaterial
                  color="#1a1c30"
                  roughness={0.95}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </>
          )}
        </group>
      ))}
    </>
  );
};

// Hanamichi — raised wooden walkway di center aisle, signature kabuki
// theater feature. Performer berjalan melalui audience to stage.
// Replace flat center aisle runner.
const Hanamichi = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  // Walkway dari z=+4.5 (back of audience) ke z=-1.8 (dais front)
  const walkwayY = 0.15;
  const walkwayW = 0.85;
  const walkwayZStart = 4.5;
  const walkwayZEnd = -2;
  const walkwayLen = walkwayZStart - walkwayZEnd;
  const walkwayZ = (walkwayZStart + walkwayZEnd) / 2;
  const woodColor = restored ? '#8a5828' : '#4a3018';
  const trimColor = '#2a1810';
  return (
    <>
      {/* Walkway top surface */}
      <mesh position={[0, walkwayY, walkwayZ]}>
        <townBoxGeometry args={[walkwayW, 0.06, walkwayLen]} />
        <meshStandardMaterial color={woodColor} roughness={0.85} />
      </mesh>
      {/* Walkway side facade — kasih grounded look (front + 2 sides) */}
      <mesh position={[0, walkwayY / 2, walkwayZ]}>
        <townBoxGeometry args={[walkwayW, walkwayY, walkwayLen]} />
        <meshStandardMaterial color={trimColor} roughness={0.95} />
      </mesh>
      {/* Plank lines along walkway — 3 thin dark strips lengthwise */}
      {[-0.3, 0, 0.3].map((x, i) => (
        <mesh
          key={`plank-${i}`}
          position={[x, walkwayY + 0.032, walkwayZ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.02, walkwayLen]} />
          <meshStandardMaterial color={trimColor} roughness={1} />
        </mesh>
      ))}
      {/* Cross plank lines — 5 across walkway width */}
      {[-2.5, -0.8, 0.8, 2.5, 4.0].map((z, i) => (
        <mesh
          key={`cross-plank-${i}`}
          position={[0, walkwayY + 0.032, z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[walkwayW - 0.05, 0.02]} />
          <meshStandardMaterial color={trimColor} roughness={1} />
        </mesh>
      ))}
      {/* Side trim rails — 2 thin strips di edge */}
      {[-walkwayW / 2 + 0.025, walkwayW / 2 - 0.025].map((x, i) => (
        <mesh
          key={`rail-${i}`}
          position={[x, walkwayY + 0.05, walkwayZ]}
        >
          <townBoxGeometry args={[0.03, 0.04, walkwayLen]} />
          <meshStandardMaterial
            color={restored ? '#5a3818' : '#2a1810'}
            roughness={0.9}
          />
        </mesh>
      ))}
    </>
  );
};

// Kertas lentera versi Blender (scripts/blender/sorotan_lentera.py,
// <BakedPropsProvider name="sorotan-lentera">): bentuk washi berusuk dan
// lambang bunga aprikot; teksturnya juga peta pendar, jadi kisi dan lambang
// jadi siluet di kertas yang menyala. Kedip tetap dari kode (matRef).
// Selama belum dimuat: mesh kode (children).
const LanternPaper = ({ name, use = true, position, matRef, paper, glow, intensity, children }) => {
  const lantern = useBakedProps();
  const geo = use ? lantern?.geo[name] : null;
  if (!geo) return children;
  const map = lantern.material.map;
  return (
    <mesh geometry={geo} position={position}>
      <meshStandardMaterial
        ref={matRef}
        map={map}
        color={paper}
        emissiveMap={map}
        emissive={glow}
        emissiveIntensity={intensity}
        roughness={0.7}
        toneMapped={false}
      />
    </mesh>
  );
};

// AndonLanterns — square paper wall lanterns (replace GallerySconces
// Western style). 4 di side walls, 2 per wall (back + front).
const AndonLanterns = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const matRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.7 + Math.sin(t * 0.4 + i * 0.6) * 0.1;
    }
  });
  // Di celah antar-poster, di atas medali (dulu di depan tengah poster).
  const sconces = [
    { x: -SIDE_WALL_X + 0.16, z: -1.25, ry: Math.PI / 2 },
    { x: -SIDE_WALL_X + 0.16, z: 1.25, ry: Math.PI / 2 },
    { x: SIDE_WALL_X - 0.16, z: -1.25, ry: -Math.PI / 2 },
    { x: SIDE_WALL_X - 0.16, z: 1.25, ry: -Math.PI / 2 },
  ];
  return (
    <>
      {sconces.map((s, i) => (
        <group
          key={`andon-${i}`}
          position={[s.x, 3.55, s.z]}
          rotation={[0, s.ry, 0]}
        >
          {!baked && (
            <>
          {/* Mount arm bracket */}
          <mesh position={[0, 0, 0.06]}>
            <townBoxGeometry args={[0.05, 0.18, 0.12]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
            </>
          )}
          {/* Andon frame — wood vertical posts (4) + bottom + top plate */}
          <group position={[0, 0, 0.22]}>
            {/* Paper body — cube w/ emissive paper material */}
            <LanternPaper
              name="KertasAndon"
              use={baked && restored}
              matRef={(m) => {
                matRefs.current[i] = m;
              }}
              paper="#f4e8c8"
              glow="#f4c478"
              intensity={0.7}
            >
            <mesh>
              <townBoxGeometry args={[0.28, 0.4, 0.24]} />
              <meshStandardMaterial
                ref={(m) => {
                  matRefs.current[i] = m;
                }}
                color={restored ? '#f4e8c8' : '#3a2818'}
                emissive={restored ? '#f4c478' : '#000000'}
                emissiveIntensity={restored ? 0.7 : 0}
                roughness={0.7}
                transparent
                opacity={0.9}
                toneMapped={false}
              />
            </mesh>
            </LanternPaper>
            {!baked && (
              <>
            {/* Top wooden cap */}
            <mesh position={[0, 0.22, 0]}>
              <townBoxGeometry args={[0.32, 0.04, 0.28]} />
              <meshStandardMaterial color="#3a2418" roughness={0.9} />
            </mesh>
            {/* Bottom wooden cap */}
            <mesh position={[0, -0.22, 0]}>
              <townBoxGeometry args={[0.32, 0.04, 0.28]} />
              <meshStandardMaterial color="#3a2418" roughness={0.9} />
            </mesh>
            {/* Vertical wooden frame posts × 4 corners */}
            {[
              { x: -0.14, z: -0.12 },
              { x: 0.14, z: -0.12 },
              { x: -0.14, z: 0.12 },
              { x: 0.14, z: 0.12 },
            ].map((p, j) => (
              <mesh key={`post-${i}-${j}`} position={[p.x, 0, p.z]}>
                <townBoxGeometry args={[0.03, 0.4, 0.03]} />
                <meshStandardMaterial color="#3a2418" roughness={0.9} />
              </mesh>
            ))}
            {/* Horizontal frame middle band */}
            <mesh position={[0, 0, 0.121]}>
              <planeGeometry args={[0.28, 0.03]} />
              <meshStandardMaterial color="#3a2418" roughness={0.9} />
            </mesh>
              </>
            )}
          </group>
          {restored && (
            <pointLight
              position={[0, 0, 0.3]}
              color="#f4d8a0"
              intensity={0.4}
              distance={2.8}
              decay={2}
            />
          )}
        </group>
      ))}
    </>
  );
};

// Torii — vermillion red Japanese gate di front gallery entrance.
// 2 pillars + kasagi (top curved lintel) + shimaki (lower straight beam).
// Replace WelcomeArch — match Japanese theme petak armeniacaTown.
const Torii = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const vermillion = restored ? '#c83828' : '#5a2018';
  const vermillionEm = restored ? '#7a1808' : '#000000';
  const baseColor = '#2a1810';
  const toriiZ = 4.4;
  const pillarH = 5;
  const pillarSpacing = SIDE_WALL_X * 2 + 0.6;
  return (
    <group position={[0, 0, toriiZ]}>
      {!baked && (
        <>
      {/* 2 vertical pillars — slight taper outward at base */}
      {[-pillarSpacing / 2, pillarSpacing / 2].map((x, i) => (
        <group key={`pillar-${i}`} position={[x, 0, 0]}>
          {/* Base stone */}
          <mesh position={[0, 0.15, 0]}>
            <townBoxGeometry args={[0.5, 0.3, 0.5]} />
            <meshStandardMaterial color={baseColor} roughness={0.95} />
          </mesh>
          {/* Pillar — cylinder slight taper */}
          <mesh position={[0, pillarH / 2 + 0.3, 0]}>
            <townCylinderGeometry args={[0.18, 0.22, pillarH, 12]} />
            <meshStandardMaterial
              color={vermillion}
              emissive={vermillionEm}
              emissiveIntensity={restored ? 0.18 : 0}
              roughness={0.85}
            />
          </mesh>
        </group>
      ))}
      {/* Shimaki — lower horizontal beam (straight), di bawah kasagi */}
      <mesh position={[0, pillarH - 0.3, 0]}>
        <townBoxGeometry args={[pillarSpacing + 0.5, 0.32, 0.34]} />
        <meshStandardMaterial
          color={vermillion}
          emissive={vermillionEm}
          emissiveIntensity={restored ? 0.18 : 0}
          roughness={0.85}
        />
      </mesh>
      {/* Gakuzuka — center plaque between beams (small block) */}
      <mesh position={[0, pillarH + 0.05, 0]}>
        <townBoxGeometry args={[0.4, 0.45, 0.12]} />
        <meshStandardMaterial
          color={vermillion}
          emissive={vermillionEm}
          emissiveIntensity={restored ? 0.2 : 0}
          roughness={0.85}
        />
      </mesh>
      {/* Kasagi — top curved horizontal lintel, slight curve up at ends.
          Approx via wider mid + smaller offsets at sides */}
      <mesh position={[0, pillarH + 0.5, 0]}>
        <townBoxGeometry args={[pillarSpacing + 1.2, 0.32, 0.5]} />
        <meshStandardMaterial
          color={vermillion}
          emissive={vermillionEm}
          emissiveIntensity={restored ? 0.18 : 0}
          roughness={0.85}
        />
      </mesh>
      {/* End upturned caps — small boxes tilted at ends mimic curve */}
      {[
        { x: -(pillarSpacing + 1.2) / 2 - 0.15, rotZ: -0.35 },
        { x: (pillarSpacing + 1.2) / 2 + 0.15, rotZ: 0.35 },
      ].map((c, i) => (
        <mesh
          key={`cap-${i}`}
          position={[c.x, pillarH + 0.6, 0]}
          rotation={[0, 0, c.rotZ]}
        >
          <townBoxGeometry args={[0.5, 0.3, 0.5]} />
          <meshStandardMaterial
            color={vermillion}
            emissive={vermillionEm}
            emissiveIntensity={restored ? 0.18 : 0}
            roughness={0.85}
          />
        </mesh>
      ))}
        </>
      )}
      {/* HTML banner di gakuzuka — Japanese-inspired text, restored */}
      {restored && (
        <Html
          position={[0, pillarH + 0.05, 0.08]}
          center
          distanceFactor={5}
          occlude={false}
          transform
        >
          <div
            className="pointer-events-none select-none text-center"
            style={{ width: 80 }}
          >
            <div
              className="text-xs leading-tight"
              style={{
                color: '#f4d8a0',
                fontFamily: '"Fraunces Variable", serif',
                fontStyle: 'italic',
                textShadow: '0 1px 3px rgba(0,0,0,0.7)',
              }}
            >
              善行
            </div>
            <div
              className="text-[6px] mt-0.5 uppercase tracking-[0.2em]"
              style={{ color: '#f4d8a0', opacity: 0.7 }}
            >
              kebaikan
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

// BonboriLanterns — round paper lanterns hanging from ceiling above
// audience area (replace Western chandelier). 3 lanterns spread.
const BonboriLanterns = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const matRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.7 + Math.sin(t * 0.5 + i * 0.6) * 0.1;
    }
  });
  const lanternY = restored ? 3.9 : 3.4;
  const positions = [
    { x: -2.5, tiltZ: restored ? 0 : 0.2 },
    { x: 0, tiltZ: restored ? 0 : -0.15 },
    { x: 2.5, tiltZ: restored ? 0 : 0.3 },
  ];
  return (
    <>
      {positions.map((p, i) => (
        <group key={`bonbori-${i}`} position={[p.x, lanternY, 0]} rotation={[0, 0, p.tiltZ]}>
          {!baked && (
            <>
          {/* Chain ke ceiling */}
          <mesh position={[0, 0.9, 0]}>
            <townCylinderGeometry args={[0.01, 0.01, 1.3, 5]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
          {/* Top cap — small wooden disc */}
          <mesh position={[0, 0.3, 0]}>
            <townCylinderGeometry args={[0.18, 0.12, 0.08, 12]} />
            <meshStandardMaterial color="#3a2418" roughness={0.9} />
          </mesh>
            </>
          )}
          {/* Lantern body — oblate sphere (paper round lamp) */}
          <LanternPaper
            name="KertasBonbori"
            use={baked && restored}
            matRef={(m) => {
              matRefs.current[i] = m;
            }}
            paper="#f4e8c0"
            glow="#f4c478"
            intensity={0.7}
          >
          <mesh position={[0, 0, 0]} scale={[1, 0.85, 1]}>
            <sphereGeometry args={[0.32, 16, 12]} />
            <meshStandardMaterial
              ref={(m) => {
                matRefs.current[i] = m;
              }}
              color={restored ? '#f4e8c0' : '#3a2818'}
              emissive={restored ? '#f4c478' : '#000000'}
              emissiveIntensity={restored ? 0.7 : 0}
              roughness={0.6}
              transparent
              opacity={0.92}
              toneMapped={false}
            />
          </mesh>
          </LanternPaper>
          {!baked && (
            <>
          {/* Vertical paper rib lines — 6 thin strips suggesting paper folds */}
          {Array.from({ length: 6 }).map((_, j) => {
            const angle = (j / 6) * Math.PI * 2;
            return (
              <mesh
                key={`rib-${i}-${j}`}
                position={[Math.cos(angle) * 0.32, 0, Math.sin(angle) * 0.32]}
                rotation={[0, -angle, 0]}
              >
                <planeGeometry args={[0.02, 0.55]} />
                <meshStandardMaterial color="#7a4a20" roughness={0.95} />
              </mesh>
            );
          })}
          {/* Bottom cap */}
          <mesh position={[0, -0.3, 0]}>
            <townCylinderGeometry args={[0.12, 0.18, 0.08, 12]} />
            <meshStandardMaterial color="#3a2418" roughness={0.9} />
          </mesh>
            </>
          )}
          {restored && (
            <pointLight
              position={[0, 0, 0]}
              color="#f4d8a0"
              intensity={0.5}
              distance={4}
              decay={2}
            />
          )}
        </group>
      ))}
    </>
  );
};

// IshiDoroLantern — Japanese stone lantern (toro). Base + chuu-dai
// (middle stone) + hi-bukuro (fire chamber dgn small window) + kasa
// (curved roof) + houju (jewel finial). 2 di plaza apron flank path.
const IshiDoroLanterns = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const matRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.55 + Math.sin(t * 0.4 + i * 0.7) * 0.12;
    }
  });
  const stoneColor = restored ? '#9a8878' : '#5a4838';
  const lanterns = [
    { x: -4, z: 7, tiltZ: restored ? 0 : 0.18 },
    { x: 4, z: 7, tiltZ: restored ? 0 : -0.22 },
  ];
  return (
    <>
      {lanterns.map((l, i) => (
        <group key={`ishi-${i}`} position={[l.x, 0, l.z]} rotation={[0, 0, l.tiltZ]}>
          {!baked && (
            <>
          {/* Base (kiso) — flat square stone */}
          <mesh position={[0, 0.1, 0]}>
            <townBoxGeometry args={[0.7, 0.2, 0.7]} />
            <meshStandardMaterial color={stoneColor} roughness={1} />
          </mesh>
          {/* Pillar (sao) — vertical cylinder slim */}
          <mesh position={[0, 0.9, 0]}>
            <townCylinderGeometry args={[0.13, 0.14, 1.4, 8]} />
            <meshStandardMaterial color={stoneColor} roughness={0.95} />
          </mesh>
          {/* Middle disc (chuu-dai) */}
          <mesh position={[0, 1.65, 0]}>
            <townCylinderGeometry args={[0.28, 0.25, 0.1, 12]} />
            <meshStandardMaterial color={stoneColor} roughness={0.95} />
          </mesh>
          {/* Fire chamber (hi-bukuro) — boxy hexagonal w/ window */}
          <mesh position={[0, 1.95, 0]}>
            <townCylinderGeometry args={[0.32, 0.32, 0.4, 6]} />
            <meshStandardMaterial color={stoneColor} roughness={0.95} />
          </mesh>
            </>
          )}
          {/* Fire window — emissive panel facing forward */}
          <LanternPaper
            name="JendelaToro"
            use={baked && restored}
            position={[0, 1.93, 0.2]}
            matRef={(m) => {
              matRefs.current[i] = m;
            }}
            paper="#f4d8a0"
            glow="#f4c478"
            intensity={0.55}
          >
          <mesh position={baked ? [0, 1.93, 0.2] : [0, 1.95, 0.34]}>
            <planeGeometry args={[0.22, 0.28]} />
            <meshStandardMaterial
              ref={(m) => {
                matRefs.current[i] = m;
              }}
              color={restored ? '#f4d8a0' : '#3a2818'}
              emissive={restored ? '#f4c478' : '#000000'}
              emissiveIntensity={restored ? 0.55 : 0}
              roughness={0.5}
              toneMapped={false}
            />
          </mesh>
          </LanternPaper>
          {!baked && (
            <>
          {/* Roof (kasa) — wider hexagonal disc, curved-ish */}
          <mesh position={[0, 2.25, 0]}>
            <townCylinderGeometry args={[0.55, 0.4, 0.18, 6]} />
            <meshStandardMaterial color={stoneColor} roughness={1} />
          </mesh>
          {/* Houju finial — jewel sphere on top */}
          <mesh position={[0, 2.46, 0]}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <meshStandardMaterial color={stoneColor} roughness={0.85} />
          </mesh>
            </>
          )}
          {restored && (
            <pointLight
              position={[0, 1.95, 0.4]}
              color="#f4d8a0"
              intensity={0.5}
              distance={3.5}
              decay={2}
            />
          )}
        </group>
      ))}
    </>
  );
};

// MatsubameBackdrop — pine tree silhouette painted di back wall, ciri
// khas Noh theater. Single big pine tree center, restored only.
const MatsubameBackdrop = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (!restored || baked) return null;
  return (
    <group position={[0, 0, BACK_WALL_Z + 0.14]}>
      {/* Trunk — vertical dark brown plane */}
      <mesh position={[0, 1.3, 0]}>
        <planeGeometry args={[0.25, 2.6]} />
        <meshStandardMaterial
          color="#3a2418"
          emissive="#1a0e08"
          emissiveIntensity={0.1}
          roughness={1}
        />
      </mesh>
      {/* Foliage clusters — dark green discs spread, mimic Noh pine */}
      {[
        { x: 0, y: 2.6, r: 1.4 },
        { x: -1, y: 2.4, r: 0.9 },
        { x: 1, y: 2.4, r: 0.9 },
        { x: -1.6, y: 2, r: 0.7 },
        { x: 1.6, y: 2, r: 0.7 },
        { x: 0, y: 3.5, r: 1 },
      ].map((c, i) => (
        <mesh key={`pine-${i}`} position={[c.x, c.y, 0]}>
          <circleGeometry args={[c.r, 16]} />
          <meshStandardMaterial
            color="#2a4828"
            emissive="#1a3020"
            emissiveIntensity={0.12}
            roughness={1}
          />
        </mesh>
      ))}
      {/* Branch lines — 3 dark angled lines suggesting branches */}
      {[
        { x: -0.5, y: 2.6, rot: -0.4, l: 1.2 },
        { x: 0.5, y: 2.6, rot: 0.4, l: 1.2 },
        { x: 0, y: 3.2, rot: 0.1, l: 0.8 },
      ].map((b, i) => (
        <mesh
          key={`branch-${i}`}
          position={[b.x, b.y, 0.01]}
          rotation={[0, 0, b.rot]}
        >
          <planeGeometry args={[b.l, 0.08]} />
          <meshStandardMaterial color="#2a1810" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

// Moon — single big bright sphere di sky, focal anchor + glow halo.
// Restored: brighter warm. Drought: muted pale.
const Moon = ({ restored }) => {
  const moonY = 22;
  const moonZ = -30;
  const moonX = -10;
  return (
    <group position={[moonX, moonY, moonZ]}>
      {/* Glow halo — large faint disc */}
      <mesh rotation={[0, Math.atan2(-moonX, -moonZ), 0]}>
        <circleGeometry args={[4, 32]} />
        <meshBasicMaterial
          color={restored ? '#f4e8c8' : '#a89878'}
          transparent
          opacity={0.06}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Inner glow */}
      <mesh rotation={[0, Math.atan2(-moonX, -moonZ), 0]}>
        <circleGeometry args={[2.2, 24]} />
        <meshBasicMaterial
          color={restored ? '#f4e8c8' : '#a89878'}
          transparent
          opacity={0.18}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Moon sphere */}
      <mesh>
        <sphereGeometry args={[1.2, 24, 16]} />
        <meshBasicMaterial
          color={restored ? '#f4e8c8' : '#a89878'}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

// PerformanceEquipment — wooden crates, prop trunk, spotlight tripod,
// cable coil, mic case di plaza area sekitar gallery. Restored:
// tertata rapi backstage style. Drought: berserakan, tumbang, terbuka.
const PerformanceEquipment = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) {
    // Peti, koper, lampu sorot berkaki tiga dll. ada di model Blender.
    return (
      <group position={[8, 0, 2]} rotation={[0, 0.4, 0]}>
        <pointLight position={[0, 2.4, 0.3]} color="#f4d8a0" intensity={0.4} distance={3} decay={2} />
      </group>
    );
  }
  // Crates — 3 wooden boxes. Restored stacked. Drought scattered.
  const crates = restored
    ? [
        { x: 6.5, y: 0.4, z: -2, w: 0.9, h: 0.8, d: 0.9, rotY: 0.1 },
        { x: 6.5, y: 1.2, z: -2, w: 0.85, h: 0.75, d: 0.85, rotY: -0.05 },
        { x: 6.4, y: 1.95, z: -2, w: 0.7, h: 0.6, d: 0.7, rotY: 0.15 },
      ]
    : [
        { x: 6.2, y: 0.4, z: -2, w: 0.9, h: 0.8, d: 0.9, rotY: 0.3, rotZ: 0 },
        { x: 4.8, y: 0.35, z: -0.3, w: 0.85, h: 0.7, d: 0.85, rotY: -0.5, rotZ: Math.PI / 2 - 0.1 },
        { x: 5.5, y: 0.3, z: 1.5, w: 0.7, h: 0.6, d: 0.7, rotY: 1.1, rotZ: 0 },
      ];
  return (
    <>
      {/* Wooden crates */}
      {crates.map((c, i) => (
        <group
          key={`crate-${i}`}
          position={[c.x, c.y, c.z]}
          rotation={[0, c.rotY, c.rotZ || 0]}
        >
          {/* Crate body */}
          <mesh>
            <townBoxGeometry args={[c.w, c.h, c.d]} />
            <meshStandardMaterial
              color={restored ? '#7a5028' : '#5a3820'}
              roughness={0.95}
            />
          </mesh>
          {/* Slat lines — 3 horizontal dark strips for wood planks look */}
          {[-c.h * 0.3, 0, c.h * 0.3].map((y, j) => (
            <mesh
              key={`slat-${i}-${j}`}
              position={[0, y, c.d / 2 + 0.001]}
            >
              <planeGeometry args={[c.w * 0.95, 0.02]} />
              <meshStandardMaterial color="#2a1810" roughness={1} />
            </mesh>
          ))}
          {/* Corner reinforcement strips */}
          {[
            { x: -c.w / 2 + 0.04, z: c.d / 2 + 0.001 },
            { x: c.w / 2 - 0.04, z: c.d / 2 + 0.001 },
          ].map((p, j) => (
            <mesh key={`corner-${i}-${j}`} position={[p.x, 0, p.z]}>
              <planeGeometry args={[0.04, c.h * 0.95]} />
              <meshStandardMaterial color="#3a2010" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Prop trunk — large brown trunk with metal corners */}
      {(() => {
        const trunkRestored = { x: -6.5, y: 0.3, z: -2, rotY: -0.1, lidOpen: false };
        const trunkDrought = { x: -5.5, y: 0.3, z: 1, rotY: 0.6, lidOpen: true };
        const t = restored ? trunkRestored : trunkDrought;
        return (
          <group position={[t.x, t.y, t.z]} rotation={[0, t.rotY, 0]}>
            {/* Trunk body */}
            <mesh>
              <townBoxGeometry args={[1.2, 0.6, 0.7]} />
              <meshStandardMaterial
                color={restored ? '#5a3a20' : '#3a2418'}
                roughness={0.9}
              />
            </mesh>
            {/* Lid — opened tilted up for drought */}
            <mesh
              position={[0, t.lidOpen ? 0.55 : 0.32, t.lidOpen ? -0.3 : 0]}
              rotation={[t.lidOpen ? -Math.PI / 3 : 0, 0, 0]}
            >
              <townBoxGeometry args={[1.2, 0.08, 0.7]} />
              <meshStandardMaterial
                color={restored ? '#6a4830' : '#4a3020'}
                roughness={0.9}
              />
            </mesh>
            {/* Metal corner caps × 4 (only visible from front) */}
            {[
              { x: -0.55, y: -0.25 },
              { x: 0.55, y: -0.25 },
              { x: -0.55, y: 0.25 },
              { x: 0.55, y: 0.25 },
            ].map((c, j) => (
              <mesh key={`corner-${j}`} position={[c.x, c.y, 0.36]}>
                <townBoxGeometry args={[0.1, 0.1, 0.04]} />
                <meshStandardMaterial
                  color={restored ? '#a87830' : '#3a2418'}
                  emissive={restored ? '#5a3818' : '#000000'}
                  emissiveIntensity={restored ? 0.15 : 0}
                  roughness={0.5}
                  metalness={restored ? 0.5 : 0.2}
                />
              </mesh>
            ))}
            {/* Lock plate front center */}
            <mesh position={[0, 0, 0.36]}>
              <townBoxGeometry args={[0.16, 0.18, 0.04]} />
              <meshStandardMaterial
                color={restored ? '#a87830' : '#3a2418'}
                roughness={0.5}
                metalness={restored ? 0.5 : 0.2}
              />
            </mesh>
          </group>
        );
      })()}

      {/* Spotlight tripod stand — outdoor */}
      {(() => {
        const tripod = restored
          ? { x: 8, y: 0, z: 2, tiltZ: 0 }
          : { x: 7.5, y: 0, z: 3.5, tiltZ: 0.7 };
        return (
          <group position={[tripod.x, tripod.y, tripod.z]} rotation={[0, 0.4, tripod.tiltZ]}>
            {/* Tripod legs × 3 */}
            {[0, 2.1, 4.2].map((rot, i) => (
              <mesh
                key={`leg-${i}`}
                position={[
                  Math.cos(rot) * 0.3,
                  0.6,
                  Math.sin(rot) * 0.3,
                ]}
                rotation={[0, rot, Math.PI / 8]}
              >
                <townCylinderGeometry args={[0.03, 0.04, 1.4, 5]} />
                <meshStandardMaterial color="#2a1810" roughness={0.9} />
              </mesh>
            ))}
            {/* Vertical pole */}
            <mesh position={[0, 1.6, 0]}>
              <townCylinderGeometry args={[0.04, 0.04, 1.6, 6]} />
              <meshStandardMaterial color="#2a1810" roughness={0.85} />
            </mesh>
            {/* Spotlight head */}
            <mesh position={[0, 2.4, 0.05]} rotation={[-0.3, 0, 0]}>
              <townCylinderGeometry args={[0.14, 0.18, 0.32, 8]} />
              <meshStandardMaterial color="#2a1810" roughness={0.85} />
            </mesh>
            {/* Bulb disk */}
            <mesh position={[0, 2.4, 0.21]} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
              <circleGeometry args={[0.13, 12]} />
              <meshStandardMaterial
                color={restored ? '#f4d8a0' : '#3a2818'}
                emissive={restored ? '#f4c478' : '#000000'}
                emissiveIntensity={restored ? 0.55 : 0}
                roughness={0.4}
                toneMapped={false}
              />
            </mesh>
            {restored && (
              <pointLight
                position={[0, 2.4, 0.3]}
                color="#f4d8a0"
                intensity={0.4}
                distance={3}
                decay={2}
              />
            )}
          </group>
        );
      })()}

      {/* Cable coil — black rubber coil */}
      {(() => {
        const cable = restored
          ? { x: 6, y: 0.05, z: -0.5, rotZ: 0 }
          : { x: 4.5, y: 0.05, z: 2.5, rotZ: 0.5 };
        return (
          <group position={[cable.x, cable.y, cable.z]}>
            <mesh rotation={[Math.PI / 2, 0, cable.rotZ]}>
              <torusGeometry args={[0.2, 0.05, 6, 16]} />
              <meshStandardMaterial color="#1a1008" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, cable.rotZ + 0.3]}>
              <torusGeometry args={[0.18, 0.05, 6, 16]} />
              <meshStandardMaterial color="#1a1008" roughness={0.85} />
            </mesh>
          </group>
        );
      })()}

      {/* Microphone case — small black case */}
      {(() => {
        const mic = restored
          ? { x: -5.8, y: 0.06, z: -1, rotY: 0.2, rotZ: 0, lidOpen: false }
          : { x: -4.3, y: 0.06, z: 0.3, rotY: 0.8, rotZ: 0, lidOpen: true };
        return (
          <group position={[mic.x, mic.y, mic.z]} rotation={[0, mic.rotY, mic.rotZ]}>
            {/* Case body */}
            <mesh>
              <townBoxGeometry args={[0.5, 0.12, 0.3]} />
              <meshStandardMaterial color="#1a1008" roughness={0.7} />
            </mesh>
            {/* Lid — opened tilted up for drought */}
            <mesh
              position={[0, mic.lidOpen ? 0.18 : 0.07, mic.lidOpen ? -0.13 : 0]}
              rotation={[mic.lidOpen ? -Math.PI / 2.5 : 0, 0, 0]}
            >
              <townBoxGeometry args={[0.5, 0.04, 0.3]} />
              <meshStandardMaterial color="#1a1008" roughness={0.7} />
            </mesh>
            {/* Handle */}
            <mesh position={[0, 0.08, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.05, 0.012, 6, 8, Math.PI]} />
              <meshStandardMaterial color="#3a2418" roughness={0.7} />
            </mesh>
          </group>
        );
      })()}

      {/* Drought extras — scattered loose props biar lebih chaos */}
      {!restored && (
        <>
          {/* Loose cable strand di lantai */}
          <mesh position={[3, 0.04, 2]} rotation={[Math.PI / 2, 0, 0.8]}>
            <torusGeometry args={[0.3, 0.04, 5, 24, Math.PI * 1.4]} />
            <meshStandardMaterial color="#1a1008" roughness={0.85} />
          </mesh>
          {/* Broken plank pieces */}
          <mesh position={[-3.5, 0.06, 2.8]} rotation={[0, 0.6, 0.3]}>
            <townBoxGeometry args={[0.6, 0.05, 0.12]} />
            <meshStandardMaterial color="#3a2010" roughness={1} />
          </mesh>
          <mesh position={[-2.5, 0.04, 3.4]} rotation={[0, 1.2, -0.2]}>
            <townBoxGeometry args={[0.5, 0.04, 0.1]} />
            <meshStandardMaterial color="#2a1810" roughness={1} />
          </mesh>
          {/* Tipped folding chair / prop stool */}
          <group position={[4, 0.15, 3.5]} rotation={[Math.PI / 2 - 0.2, 0.5, 0]}>
            <mesh position={[0, 0.3, 0]}>
              <townBoxGeometry args={[0.45, 0.08, 0.4]} />
              <meshStandardMaterial color="#3a2418" roughness={0.95} />
            </mesh>
            <mesh position={[-0.2, 0.05, -0.18]}>
              <townBoxGeometry args={[0.05, 0.4, 0.05]} />
              <meshStandardMaterial color="#2a1810" roughness={0.95} />
            </mesh>
            <mesh position={[0.2, 0.05, -0.18]}>
              <townBoxGeometry args={[0.05, 0.4, 0.05]} />
              <meshStandardMaterial color="#2a1810" roughness={0.95} />
            </mesh>
          </group>
        </>
      )}
    </>
  );
};

// PlazaStatue — small monument di plaza, behind entrance area di z
// jauh. Sederhana: pedestal + abstract figure (sphere + cone).
const PlazaStatue = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  const stoneColor = restored ? '#b8a888' : '#5a4838';
  return (
    <group position={[-9, 0, 6]}>
      {/* Pedestal — 3 tier */}
      <mesh position={[0, 0.2, 0]}>
        <townBoxGeometry args={[1.2, 0.4, 1.2]} />
        <meshStandardMaterial
          color={restored ? '#7a5840' : '#3a2818'}
          roughness={0.95}
        />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <townBoxGeometry args={[1, 0.25, 1]} />
        <meshStandardMaterial
          color={restored ? '#8a6850' : '#4a3828'}
          roughness={0.9}
        />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <townBoxGeometry args={[0.8, 0.15, 0.8]} />
        <meshStandardMaterial
          color={restored ? '#9a7860' : '#5a4838'}
          roughness={0.85}
        />
      </mesh>
      {/* Figure — abstract: body sphere + raised arm cone */}
      <mesh position={[0, 1.15, 0]}>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color={stoneColor} roughness={0.9} />
      </mesh>
      {/* Raised hand/figure top */}
      <mesh position={[0, 1.6, 0]}>
        <coneGeometry args={[0.16, 0.5, 8]} />
        <meshStandardMaterial color={stoneColor} roughness={0.9} />
      </mesh>
      {/* Tiny finial top — symbolic */}
      <mesh position={[0, 1.95, 0]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshStandardMaterial
          color={restored ? '#d4a848' : '#3a2418'}
          emissive={restored ? '#a87830' : '#000000'}
          emissiveIntensity={restored ? 0.3 : 0}
          roughness={0.5}
          metalness={restored ? 0.5 : 0.1}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

// CobblePath — stone slabs dari outer plaza ke gallery entrance,
// kasih clear approach feel. Spread from z=+8 (jauh dari gallery)
// sampai z=+5 (di front gallery opening).
const CobblePath = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  const stoneColor = restored ? '#7a5a3a' : '#4a3424';
  const positions = [
    { x: -0.6, z: 5.8, w: 1.2, d: 0.6, rot: 0 },
    { x: 0.6, z: 5.8, w: 1.2, d: 0.6, rot: 0 },
    { x: -0.6, z: 6.7, w: 1.2, d: 0.6, rot: 0 },
    { x: 0.6, z: 6.7, w: 1.2, d: 0.6, rot: 0 },
    { x: -0.6, z: 7.6, w: 1.2, d: 0.6, rot: 0 },
    { x: 0.6, z: 7.6, w: 1.2, d: 0.6, rot: 0 },
    { x: -0.6, z: 8.5, w: 1.2, d: 0.6, rot: 0 },
    { x: 0.6, z: 8.5, w: 1.2, d: 0.6, rot: 0 },
  ];
  return (
    <>
      {positions.map((p, i) => (
        <mesh
          key={`cobble-${i}`}
          position={[p.x, -0.04, p.z]}
          rotation={[-Math.PI / 2, 0, p.rot]}
        >
          <planeGeometry args={[p.w - 0.05, p.d - 0.05]} />
          <meshStandardMaterial color={stoneColor} roughness={1} />
        </mesh>
      ))}
    </>
  );
};

// EntranceColumns — 2 decorative columns flanking gallery opening
// (di front edge side walls), kasih architectural framing.
const EntranceColumns = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (baked) return null;
  const columnColor = restored ? '#d4c0a0' : '#6a5040';
  const capitalColor = restored ? '#d4a848' : '#3a2418';
  const positions = [-SIDE_WALL_X, SIDE_WALL_X];
  return (
    <>
      {positions.map((x, i) => (
        <group key={`col-${i}`} position={[x, 0, 4]}>
          {/* Column base */}
          <mesh position={[0, 0.2, 0]}>
            <townBoxGeometry args={[0.55, 0.4, 0.55]} />
            <meshStandardMaterial color={columnColor} roughness={0.9} />
          </mesh>
          {/* Column shaft */}
          <mesh position={[0, 2.6, 0]}>
            <townCylinderGeometry args={[0.22, 0.24, 4.4, 12]} />
            <meshStandardMaterial color={columnColor} roughness={0.85} />
          </mesh>
          {/* Capital — top decorative */}
          <mesh position={[0, 4.95, 0]}>
            <townBoxGeometry args={[0.5, 0.3, 0.5]} />
            <meshStandardMaterial
              color={capitalColor}
              emissive={restored ? '#7a5818' : '#000000'}
              emissiveIntensity={restored ? 0.18 : 0}
              roughness={0.55}
              metalness={restored ? 0.4 : 0.1}
              toneMapped={false}
            />
          </mesh>
          {/* Capital top plate */}
          <mesh position={[0, 5.15, 0]}>
            <townBoxGeometry args={[0.6, 0.08, 0.6]} />
            <meshStandardMaterial
              color={capitalColor}
              roughness={0.55}
              metalness={restored ? 0.4 : 0.1}
            />
          </mesh>
        </group>
      ))}
    </>
  );
};

// DistantCitySilhouette — line of dark city silhouette buildings di
// far horizon, kasih depth perception + konteks lokasi (gallery di
// pinggir kota). Subtle, dark, far away.
const DistantCitySilhouette = ({ restored }) => {
  // 7 buildings tersebar di belakang back wall + 5 di samping
  const buildings = [
    // Behind back wall
    { x: -8, z: -22, w: 3, h: 4.5 },
    { x: -3.5, z: -25, w: 2.5, h: 5 },
    { x: 0, z: -23, w: 3.5, h: 3.8 },
    { x: 4, z: -24, w: 2.8, h: 4.8 },
    { x: 8, z: -22, w: 2.5, h: 4 },
    { x: -11, z: -20, w: 2, h: 3.5 },
    { x: 11, z: -20, w: 2.2, h: 3.8 },
    // Far behind, taller
    { x: -2, z: -28, w: 1.8, h: 6 },
    { x: 3, z: -27, w: 2.2, h: 5.5 },
    // Sides
    { x: -22, z: -8, w: 3, h: 4 },
    { x: -24, z: 2, w: 2.5, h: 3.8 },
    { x: 22, z: -5, w: 3, h: 4.5 },
    { x: 25, z: 4, w: 2.5, h: 4 },
  ];
  return (
    <>
      {buildings.map((b, i) => (
        <mesh key={`city-${i}`} position={[b.x, b.h / 2, b.z]}>
          <townBoxGeometry args={[b.w, b.h, 0.4]} />
          <meshStandardMaterial
            color={restored ? '#1a0e08' : '#0a0604'}
            roughness={1}
          />
        </mesh>
      ))}
    </>
  );
};

// DroughtDebris — scattered rubble pieces di floor saat hancur lebur.
// Kayu pecah, batu, fabric scrap. Spread across viewing area + stage.
// Drought only.
const DroughtDebris = ({ restored }) => {
  if (restored) return null;
  // Deterministic positions via seed for visual consistency.
  const debris = [
    { x: -3, y: 0.04, z: 2.3, sx: 0.4, sy: 0.08, sz: 0.3, rot: 0.4, color: '#3a2818' },
    { x: 2.5, y: 0.03, z: 1.8, sx: 0.25, sy: 0.06, sz: 0.4, rot: -0.7, color: '#2a1810' },
    { x: -1.5, y: 0.05, z: -0.3, sx: 0.35, sy: 0.1, sz: 0.25, rot: 0.9, color: '#3a2418' },
    { x: 1.2, y: 0.04, z: -1.8, sx: 0.3, sy: 0.07, sz: 0.35, rot: -0.3, color: '#2a1810' },
    { x: -2.2, y: 0.03, z: -2.5, sx: 0.22, sy: 0.05, sz: 0.18, rot: 1.1, color: '#3a2818' },
    { x: 3.5, y: 0.04, z: 0.5, sx: 0.4, sy: 0.08, sz: 0.22, rot: 0.2, color: '#2a1810' },
    { x: -4.2, y: 0.03, z: -1, sx: 0.18, sy: 0.06, sz: 0.3, rot: -0.5, color: '#3a2418' },
    { x: 4, y: 0.04, z: -2.8, sx: 0.28, sy: 0.09, sz: 0.2, rot: 0.7, color: '#2a1810' },
    { x: 0.5, y: 0.03, z: 3.4, sx: 0.32, sy: 0.05, sz: 0.4, rot: -1, color: '#3a2818' },
    { x: -0.8, y: 0.04, z: 0.8, sx: 0.2, sy: 0.06, sz: 0.22, rot: 0.5, color: '#2a1810' },
  ];
  return (
    <>
      {debris.map((d, i) => (
        <mesh key={`debris-${i}`} position={[d.x, d.y, d.z]} rotation={[0.1, d.rot, 0.15]}>
          <townBoxGeometry args={[d.sx, d.sy, d.sz]} />
          <meshStandardMaterial color={d.color} roughness={1} />
        </mesh>
      ))}
      {/* Fabric scraps — dark cloth strips on floor near tirai location */}
      {[
        { x: -DAIS_W / 2 - 0.5, z: BACK_WALL_Z + 1.8, rot: 0.6 },
        { x: DAIS_W / 2 + 0.5, z: BACK_WALL_Z + 1.6, rot: -0.4 },
        { x: -1.5, z: BACK_WALL_Z + 0.8, rot: 1.2 },
      ].map((s, i) => (
        <mesh
          key={`scrap-${i}`}
          position={[s.x, 0.01, s.z]}
          rotation={[-Math.PI / 2, 0, s.rot]}
        >
          <planeGeometry args={[0.5, 0.7]} />
          <meshStandardMaterial color="#2a0c0c" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* Dust mounds — dark patches di floor */}
      {[
        { x: -2, z: 1.5, r: 0.5 },
        { x: 1.8, z: -0.5, r: 0.4 },
        { x: 3, z: 2, r: 0.45 },
        { x: -3.5, z: -2, r: 0.4 },
      ].map((d, i) => (
        <mesh
          key={`dust-${i}`}
          position={[d.x, 0.005, d.z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[d.r, 12]} />
          <meshStandardMaterial
            color="#1a0e08"
            roughness={1}
            transparent
            opacity={0.6}
          />
        </mesh>
      ))}
    </>
  );
};

// WallCracks — dark crack lines di walls saat drought. Visible
// damage texture. Drought only.
const WallCracks = ({ restored }) => {
  if (restored) return null;
  return (
    <>
      {/* Back wall cracks — 3 diagonal lines */}
      {[
        { x: -3, y: 3, rot: 0.4, w: 0.04, h: 2.2 },
        { x: 2.5, y: 2.5, rot: -0.5, w: 0.05, h: 2.6 },
        { x: 0.5, y: 1.5, rot: 0.7, w: 0.04, h: 1.8 },
      ].map((c, i) => (
        <mesh
          key={`crack-back-${i}`}
          position={[c.x, c.y, BACK_WALL_Z + 0.14]}
          rotation={[0, 0, c.rot]}
        >
          <planeGeometry args={[c.w, c.h]} />
          <meshStandardMaterial color="#1a0a04" roughness={1} />
        </mesh>
      ))}
      {/* Left wall cracks */}
      {[
        { z: -1, y: 3.2, rot: -0.6, w: 0.04, h: 2.4 },
        { z: 1.5, y: 2.8, rot: 0.3, w: 0.05, h: 2 },
      ].map((c, i) => (
        <mesh
          key={`crack-left-${i}`}
          position={[-SIDE_WALL_X + 0.14, c.y, c.z]}
          rotation={[0, Math.PI / 2, c.rot]}
        >
          <planeGeometry args={[c.w, c.h]} />
          <meshStandardMaterial color="#1a0a04" roughness={1} />
        </mesh>
      ))}
      {/* Right wall cracks */}
      {[
        { z: -2, y: 2.5, rot: 0.5, w: 0.04, h: 2.2 },
        { z: 0.8, y: 3.5, rot: -0.4, w: 0.05, h: 1.8 },
      ].map((c, i) => (
        <mesh
          key={`crack-right-${i}`}
          position={[SIDE_WALL_X - 0.14, c.y, c.z]}
          rotation={[0, -Math.PI / 2, c.rot]}
        >
          <planeGeometry args={[c.w, c.h]} />
          <meshStandardMaterial color="#1a0a04" roughness={1} />
        </mesh>
      ))}
    </>
  );
};

// CofferedCeilingBeams — wooden grid pattern di ceiling above audience.
// 3 cross beams (X-dir) + 4 perpendicular (Z-dir) kasih architectural
// depth tanpa solid ceiling (gallery tetep "terbuka").
const CofferedCeilingBeams = ({ restored }) => {
  const beamColor = restored ? '#5a3a20' : '#3a2418';
  const beamY = 5.1;
  return (
    <>
      {/* Cross beams X direction — span full GALLERY_W di z positions */}
      {[-2.5, 0, 2.5].map((z, i) => (
        <mesh key={`beam-x-${i}`} position={[0, beamY, z]}>
          <townBoxGeometry args={[GALLERY_W - 1, 0.18, 0.16]} />
          <meshStandardMaterial color={beamColor} roughness={0.95} />
        </mesh>
      ))}
      {/* Perpendicular Z direction — short spans di x positions */}
      {[-5, -1.5, 1.5, 5].map((x, i) => (
        <mesh key={`beam-z-${i}`} position={[x, beamY, 0]}>
          <townBoxGeometry args={[0.16, 0.18, 5.5]} />
          <meshStandardMaterial color={beamColor} roughness={0.95} />
        </mesh>
      ))}
    </>
  );
};

// Cangkang JSX lama: lantai utama, dinding U, balok langit-langit.
const LegacyShell = ({ restored }) => (
  <>
    <ExhibitionMainFloor restored={restored} />
    <GalleryWalls restored={restored} />
    <CofferedCeilingBeams restored={restored} />
  </>
);
// Dicek di r5 (desktop, ACES + eksposur 1,4): 0,35 menyamakan nada lama.
const SOROTAN_SHELL_BRIGHTNESS = 0.35;

/**
 * Isi Panggung Sorotan dari Blender (scripts/blender/sorotan_isi.py): panggung,
 * hanamichi, kursi, bangku, taiko, mimbar, tirai, lukisan pinus, rel lampu,
 * lentera (badan), torii, nobori, tiang, medali, tong sake, peti dan patung.
 * Saat modelnya tampil, komponen JSX di bawah tidak menggambar badannya lagi;
 * yang hidup tetap dari kode: kertas andon/bonbori yang berkedip, lampu kaki,
 * lampu lorong, bola lampu mimbar, kaca api ishidoro, teks Html, sinar, debu
 * dan semua pointLight. Gagal dimuat = versi JSX seperti dulu. Gersang = JSX.
 */
const BakedIsi = createContext(false);

const IsiModel = ({ onReady }) => {
  useEffect(() => {
    onReady(true);
    return () => onReady(false);
  }, [onReady]);
  return (
    <>
      <BakedShell name="sorotan-isi" mesh="Isi" brightness={SOROTAN_SHELL_BRIGHTNESS} />
      <BakedShell name="sorotan-isi" mesh="Luar" brightness={SOROTAN_SHELL_BRIGHTNESS} />
    </>
  );
};


// AisleFloorLights — embedded small emissive dots along center aisle,
// kasih warm "stage runway" guide light. Restored only.
const AisleFloorLights = ({ restored }) => {
  const matRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.7 + Math.sin(t * 0.6 + i * 0.3) * 0.12;
    }
  });
  if (!restored) return null;
  // Embedded di hanamichi walkway surface (y=0.19), spread along
  // walkway length (z=-2 ke +4.5).
  const positions = [-1.5, -0.3, 0.9, 2.1, 3.3];
  return (
    <>
      {positions.map((z, i) => (
        <mesh
          key={`aisle-light-${i}`}
          position={[0, 0.195, z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[0.06, 12]} />
          <meshStandardMaterial
            ref={(m) => {
              matRefs.current[i] = m;
            }}
            color="#f4d8a0"
            emissive="#f4c478"
            emissiveIntensity={0.7}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
};

// WallMedallions — small decorative ornaments mounted di side walls
// between poster slots. Restored only.
const WallMedallions = ({ restored }) => {
  const baked = useContext(BakedIsi);
  if (!restored || baked) return null;
  // Position between poster slots on each wall — di z between WALL_POSITIONS
  // slot 0 dan slot 1 (z=-1.25), dan slot 1 dan slot 2 (z=+1.25).
  const positions = [
    { x: -SIDE_WALL_X + 0.16, z: -1.25, ry: Math.PI / 2 },
    { x: -SIDE_WALL_X + 0.16, z: 1.25, ry: Math.PI / 2 },
    { x: SIDE_WALL_X - 0.16, z: -1.25, ry: -Math.PI / 2 },
    { x: SIDE_WALL_X - 0.16, z: 1.25, ry: -Math.PI / 2 },
  ];
  return (
    <>
      {positions.map((p, i) => (
        <group
          key={`medallion-${i}`}
          position={[p.x, 2.7, p.z]}
          rotation={[0, p.ry, 0]}
        >
          {/* Outer ring — gold */}
          <mesh>
            <torusGeometry args={[0.18, 0.025, 8, 16]} />
            <meshStandardMaterial
              color="#d4a848"
              emissive="#a87830"
              emissiveIntensity={0.32}
              roughness={0.5}
              metalness={0.5}
              toneMapped={false}
            />
          </mesh>
          {/* Inner medallion plate */}
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.15, 16]} />
            <meshStandardMaterial
              color="#7a3030"
              emissive="#3a1010"
              emissiveIntensity={0.18}
              roughness={0.85}
            />
          </mesh>
          {/* Center bead — gold */}
          <mesh position={[0, 0, 0.04]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial
              color="#d4a848"
              emissive="#a87830"
              emissiveIntensity={0.35}
              roughness={0.45}
              metalness={0.55}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </>
  );
};

// PanggungDais — low raised stage platform di base back wall. Center
// featured poster sit "on stage" backdrop. 4 wide × 1.5 deep × 0.3
// high. Restored: brighter wood + edge lip. Drought: muted.
const DAIS_W = 6;
const DAIS_D = 2;
const DAIS_H = 0.4;
const DAIS_Z = BACK_WALL_Z + 0.13 + DAIS_D / 2;

const PanggungDais = (props) => (useContext(BakedIsi) ? null : <PanggungDaisJsx {...props} />);

const PanggungDaisJsx = ({ restored }) => (
  <>
    {/* Dais base — darker color biar contrast dari floor (lantai
        warm brown, dais base coklat tua kebumian — gak blend) */}
    <mesh position={[0, DAIS_H / 2, DAIS_Z]}>
      <townBoxGeometry args={[DAIS_W, DAIS_H, DAIS_D]} />
      <meshStandardMaterial
        color={restored ? '#6a3818' : '#3a2010'}
        roughness={0.85}
      />
    </mesh>
    {/* Dais surface — slightly polished top */}
    <mesh position={[0, DAIS_H + 0.005, DAIS_Z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[DAIS_W - 0.08, DAIS_D - 0.08]} />
      <meshStandardMaterial
        color={restored ? '#c88848' : '#6a4828'}
        roughness={0.7}
      />
    </mesh>
    {/* Front lip edge — dark trim */}
    <mesh position={[0, DAIS_H / 2, DAIS_Z + DAIS_D / 2 + 0.025]}>
      <townBoxGeometry args={[DAIS_W + 0.04, DAIS_H + 0.04, 0.05]} />
      <meshStandardMaterial color="#3a2010" roughness={0.95} />
    </mesh>
    {/* Plank lines on dais — 3 thin strips for wood texture */}
    {[-1.2, 0, 1.2].map((x, i) => (
      <mesh
        key={`dais-plank-${i}`}
        position={[x, DAIS_H + 0.012, DAIS_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[0.03, DAIS_D - 0.1]} />
        <meshStandardMaterial color="#1a0e08" roughness={1} />
      </mesh>
    ))}
    {/* Side steps — 2 step rises di kanan-kiri dais, kasih akses naik */}
    {[-DAIS_W / 2 - 0.3, DAIS_W / 2 + 0.3].map((x, i) => (
      <mesh
        key={`step-${i}`}
        position={[x, DAIS_H / 4, DAIS_Z]}
      >
        <townBoxGeometry args={[0.5, DAIS_H / 2, DAIS_D - 0.1]} />
        <meshStandardMaterial
          color={restored ? '#7a5028' : '#3a2818'}
          roughness={0.95}
        />
      </mesh>
    ))}
    {/* Drought cracks — dark zigzag lines across dais surface */}
    {!restored && (
      <>
        {[
          { x: -1.2, z: 0, rot: 0.3, w: 0.04, h: 1.6 },
          { x: 0.8, z: 0.1, rot: -0.5, w: 0.05, h: 1.4 },
          { x: 2, z: -0.2, rot: 0.8, w: 0.04, h: 1.2 },
          { x: -2.3, z: 0.2, rot: -0.3, w: 0.04, h: 1 },
        ].map((c, i) => (
          <mesh
            key={`dais-crack-${i}`}
            position={[c.x, DAIS_H + 0.015, DAIS_Z + c.z]}
            rotation={[-Math.PI / 2, 0, c.rot]}
          >
            <planeGeometry args={[c.w, c.h]} />
            <meshStandardMaterial color="#1a0a04" roughness={1} />
          </mesh>
        ))}
        {/* Missing corner chunk — dark box di pojok kiri-depan dais
            (simulasi chunk lepas) */}
        <mesh
          position={[
            -DAIS_W / 2 + 0.18,
            DAIS_H / 2,
            DAIS_Z + DAIS_D / 2 - 0.18,
          ]}
        >
          <townBoxGeometry args={[0.4, DAIS_H + 0.02, 0.4]} />
          <meshStandardMaterial color="#1a0a04" roughness={1} />
        </mesh>
        {/* Fallen chunk debris di lantai depan dais — pieces yang lepas */}
        <mesh
          position={[-DAIS_W / 2 + 0.4, 0.05, DAIS_Z + DAIS_D / 2 + 0.4]}
          rotation={[0.3, 0.6, 0.2]}
        >
          <townBoxGeometry args={[0.3, 0.1, 0.25]} />
          <meshStandardMaterial color="#3a2818" roughness={1} />
        </mesh>
        <mesh
          position={[-DAIS_W / 2 + 0.1, 0.03, DAIS_Z + DAIS_D / 2 + 0.7]}
          rotation={[0.1, 1.1, 0.4]}
        >
          <townBoxGeometry args={[0.18, 0.06, 0.2]} />
          <meshStandardMaterial color="#2a1810" roughness={1} />
        </mesh>
      </>
    )}
  </>
);

// StageCurtainSwag — fabric drape di top back wall (di bawah crown
// molding) + 2 side curtain legs framing back wall. Restored: deep red
// velvet w/ gold tassels. Drought: muted.
const StageCurtainSwag = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const swagRefs = useRef([]);
  const legRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < swagRefs.current.length; i += 1) {
      const m = swagRefs.current[i];
      if (m) m.rotation.x = Math.sin(t * 0.45 + i * 0.4) * 0.015;
    }
    for (let i = 0; i < legRefs.current.length; i += 1) {
      const m = legRefs.current[i];
      if (m) m.rotation.z = Math.sin(t * 0.35 + i * 0.6) * 0.012;
    }
  });
  const swagY = WALL_H - 0.65;
  const swagZ = BACK_WALL_Z + 0.15;
  const railColor = restored ? '#5a3a20' : '#3a2418';
  const railEm = restored ? '#a87830' : '#000000';
  // Kabuki joushiki-maku stripes — black/orange/green/green/orange/black
  // symmetric across 6 panels. Drought: all muted dark.
  const kabukiColors = restored
    ? ['#1a1410', '#c87838', '#4a8038', '#4a8038', '#c87838', '#1a1410']
    : ['#1a1410', '#5a3818', '#2a4828', '#2a4828', '#5a3818', '#1a1410'];
  const kabukiEm = restored
    ? ['#000000', '#7a3818', '#2a5020', '#2a5020', '#7a3818', '#000000']
    : ['#000000', '#000000', '#000000', '#000000', '#000000', '#000000'];
  return (
    <>
      {!baked && (
        <>
      {/* Curtain rail — horizontal bar mounted di back wall, swag
          panels gantung dari sini supaya gak keliatan melayang. */}
      <mesh
        position={[0, swagY + 0.55, swagZ - 0.02]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <townCylinderGeometry args={[0.06, 0.06, GALLERY_W - 0.5, 8]} />
        <meshStandardMaterial
          color={railColor}
          emissive={railEm}
          emissiveIntensity={restored ? 0.2 : 0}
          roughness={0.5}
          metalness={0.5}
          toneMapped={false}
        />
      </mesh>
      {/* Rail mounts — 2 brackets di sisi yang anchor rail ke wall */}
      {[-GALLERY_W / 2 + 0.4, GALLERY_W / 2 - 0.4].map((x, i) => (
        <mesh
          key={`rail-mount-${i}`}
          position={[x, swagY + 0.55, swagZ + 0.04]}
        >
          <townBoxGeometry args={[0.1, 0.18, 0.12]} />
          <meshStandardMaterial color="#3a2418" roughness={0.9} />
        </mesh>
      ))}
      {/* Top swag — 6 kabuki stripe panels (joushiki-maku) across back
          wall width. Each panel = different stripe color. */}
      {[-5, -3, -1, 1, 3, 5].map((x, i) => (
        <mesh
          key={`swag-${i}`}
          ref={(m) => {
            swagRefs.current[i] = m;
          }}
          position={[x, swagY, swagZ]}
        >
          <planeGeometry args={[2.1, 1]} />
          <meshStandardMaterial
            color={kabukiColors[i]}
            emissive={kabukiEm[i]}
            emissiveIntensity={restored ? 0.18 : 0}
            roughness={0.95}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Tassels — gold beads di tiap swag join, restored only */}
      {restored &&
        [-4, -2, 0, 2, 4].map((x, i) => (
          <mesh key={`tassel-${i}`} position={[x, swagY - 0.5, swagZ + 0.02]}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <meshStandardMaterial
              color="#d4a848"
              emissive="#a87830"
              emissiveIntensity={0.4}
              roughness={0.5}
              metalness={0.5}
              toneMapped={false}
            />
          </mesh>
        ))}
      {/* Side legs — vertical curtain panels framing back wall, dari
          swag turun ke dais level */}
      {[-DAIS_W / 2 - 0.5, DAIS_W / 2 + 0.5].map((x, i) => (
        <mesh
          key={`leg-${i}`}
          ref={(m) => {
            legRefs.current[i] = m;
          }}
          position={[x, (swagY + DAIS_H) / 2, swagZ]}
        >
          <planeGeometry args={[0.8, swagY - DAIS_H]} />
          <meshStandardMaterial
            color={restored ? '#6a1414' : '#2a0c0c'}
            emissive={restored ? '#2a0606' : '#000000'}
            emissiveIntensity={restored ? 0.12 : 0}
            roughness={0.95}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Leg tie-back — gold cord cinch di mid-height legs, restored */}
      {restored &&
        [-DAIS_W / 2 - 0.5, DAIS_W / 2 + 0.5].map((x, i) => (
          <mesh
            key={`legtie-${i}`}
            position={[x, (swagY + DAIS_H) / 2 - 0.2, swagZ + 0.06]}
          >
            <torusGeometry args={[0.18, 0.03, 6, 12]} />
            <meshStandardMaterial
              color="#d4a848"
              emissive="#a87830"
              emissiveIntensity={0.35}
              roughness={0.5}
              metalness={0.4}
            />
          </mesh>
        ))}
        </>
      )}
      {/* Backdrop banner — italic serif text di tengah back wall di
          atas curtain swag. HTML transform-positioned, restored only. */}
      {restored && (
        <Html
          position={[0, swagY + 0.7, swagZ + 0.02]}
          center
          distanceFactor={5}
          occlude={false}
          transform
        >
          <div
            className="pointer-events-none select-none text-center"
            style={{ width: 320 }}
          >
            <div
              className="text-[10px] uppercase tracking-[0.3em] mb-1"
              style={{ color: '#d4a848' }}
            >
              ✦ ✦ ✦
            </div>
            <div
              className="text-[20px] leading-tight"
              style={{
                color: '#f4d8a0',
                fontFamily: '"Fraunces Variable", serif',
                fontStyle: 'italic',
                textShadow: '0 2px 8px rgba(0,0,0,0.6)',
              }}
            >
              Sorotan Kebaikan
            </div>
          </div>
        </Html>
      )}
    </>
  );
};

// StageLectern — small wooden podium di center dais. Symbolic panggung
// prop "panggung nungguin satu cerita yang berani dipentasin". Restored
// dapet gold trim + lamp baca; drought wood polos.
const StageLectern = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const lampMatRef = useRef();
  useFrame((state) => {
    if (lampMatRef.current && restored) {
      const t = state.clock.elapsedTime;
      lampMatRef.current.emissiveIntensity = 0.65 + Math.sin(t * 0.7) * 0.1;
    }
  });
  // Drought: lectern tipped over di lantai depan dais (rebah ke
  // samping). Restored: berdiri tegak di center dais.
  const lecternPosition = restored
    ? [0, DAIS_H, DAIS_Z]
    : [0.8, 0.4, DAIS_Z + DAIS_D / 2 + 0.4];
  const lecternRotation = restored ? [0, 0, 0] : [0, 0.3, Math.PI / 2 - 0.2];
  return (
    <group position={lecternPosition} rotation={lecternRotation}>
      {!baked && (
        <>
      {/* Lectern base — wider bottom */}
      <mesh position={[0, 0.4, 0]}>
        <townBoxGeometry args={[0.55, 0.8, 0.5]} />
        <meshStandardMaterial
          color={restored ? '#7a5028' : '#3a2818'}
          roughness={0.85}
        />
      </mesh>
      {/* Lectern top — angled writing surface */}
      <mesh position={[0, 0.86, 0]} rotation={[-Math.PI / 8, 0, 0]}>
        <townBoxGeometry args={[0.55, 0.05, 0.4]} />
        <meshStandardMaterial
          color={restored ? '#9a6838' : '#4a3820'}
          roughness={0.75}
        />
      </mesh>
      {/* Gold band trim — restored */}
      {restored && (
        <mesh position={[0, 0.05, 0.26]}>
          <townBoxGeometry args={[0.56, 0.04, 0.02]} />
          <meshStandardMaterial
            color="#d4a848"
            emissive="#a87830"
            emissiveIntensity={0.3}
            roughness={0.5}
            metalness={0.5}
            toneMapped={false}
          />
        </mesh>
      )}
        </>
      )}
      {/* Reading lamp — small bulb di top, restored only */}
      {restored && (
        <>
          {!baked && (
            <>
          <mesh position={[0.18, 0.95, 0.05]}>
            <townCylinderGeometry args={[0.02, 0.02, 0.15, 6]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
          <mesh position={[0.18, 1.05, 0.08]} rotation={[Math.PI / 4, 0, 0]}>
            <coneGeometry args={[0.06, 0.08, 8]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
            </>
          )}
          <mesh position={[0.18, 1.04, 0.13]}>
            <sphereGeometry args={[0.04, 8, 6]} />
            <meshStandardMaterial
              ref={lampMatRef}
              color="#f4d8a0"
              emissive="#f4c478"
              emissiveIntensity={0.65}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0.18, 1.02, 0.15]}
            color="#f4d8a0"
            intensity={0.3}
            distance={1.5}
            decay={2}
          />
        </>
      )}
    </group>
  );
};

// VolumetricBeams — visible light cones dari track lights ke dais.
// Additive blending, transparent. Restored only.
const VolumetricBeams = ({ restored }) => {
  if (!restored) return null;
  const positions = [-2.4, -0.8, 0.8, 2.4];
  const trackZ = BACK_WALL_Z + 2.2;
  return (
    <>
      {positions.map((x, i) => {
        // Beam angled dari track posisi turun ke dais center
        const beamLength = 4.5;
        return (
          <mesh
            key={`vbeam-${i}`}
            position={[x, TRACK_BEAM_Y - 1.1, trackZ - 0.7]}
            rotation={[0.3, 0, 0]}
          >
            <coneGeometry args={[0.7, beamLength, 12, 1, true]} />
            <meshBasicMaterial
              color="#f4d8a0"
              transparent
              opacity={0.06}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
    </>
  );
};

// StageDustMotes — small particles floating di stage area, kasih
// atmospheric depth. Restored only.
const StageDustMotes = ({ count = 20 }) => {
  const groupRef = useRef();
  const positions = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i += 1) {
      arr.push({
        x: ((i * 13) % 100) / 100 * 6 - 3,
        y: 0.8 + ((i * 17) % 100) / 100 * 3,
        z: DAIS_Z + ((i * 23) % 100) / 100 * 1.5 - 0.5,
        phase: ((i * 31) % 100) / 100 * Math.PI * 2,
      });
    }
    return arr;
  }, [count]);
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < groupRef.current.children.length; i += 1) {
      const m = groupRef.current.children[i];
      const p = positions[i];
      if (!m || !p) continue;
      m.position.y = p.y + Math.sin(t * 0.3 + p.phase) * 0.2;
      m.position.x = p.x + Math.cos(t * 0.2 + p.phase) * 0.15;
    }
  });
  return (
    <group ref={groupRef}>
      {positions.map((p, i) => (
        <mesh key={`stage-dust-${i}`} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[0.025, 4, 3]} />
          <meshBasicMaterial
            color="#f4e8a0"
            transparent
            opacity={0.5}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
};

// DaisStepLight — emissive strip under dais front lip, kasih warm
// glow di edge dais. Restored only.
const DaisStepLight = ({ restored }) => {
  const matRef = useRef();
  useFrame((state) => {
    if (matRef.current && restored) {
      const t = state.clock.elapsedTime;
      matRef.current.emissiveIntensity = 0.55 + Math.sin(t * 0.4) * 0.08;
    }
  });
  if (!restored) return null;
  return (
    <mesh position={[0, 0.04, DAIS_Z + DAIS_D / 2 + 0.04]}>
      <townBoxGeometry args={[DAIS_W - 0.2, 0.02, 0.02]} />
      <meshStandardMaterial
        ref={matRef}
        color="#f4d8a0"
        emissive="#f4c478"
        emissiveIntensity={0.55}
        toneMapped={false}
      />
    </mesh>
  );
};

// DaisFootlights — 5 small emissive disks di front edge of dais,
// pointing up + warm point lights. Restored only.
const DaisFootlights = ({ restored }) => {
  const baked = useContext(BakedIsi);
  const matRefs = useRef([]);
  useFrame((state) => {
    if (!restored) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.7 + Math.sin(t * 1.2 + i * 0.5) * 0.12;
    }
  });
  if (!restored) return null;
  const positions = [-1.6, -0.8, 0, 0.8, 1.6];
  const y = DAIS_H + 0.05;
  const z = DAIS_Z + DAIS_D / 2 - 0.08;
  return (
    <>
      {positions.map((x, i) => (
        <group key={`foot-${i}`} position={[x, y, z]}>
          {!baked && (
            <>
          {/* Housing — small dome */}
          <mesh>
            <sphereGeometry args={[0.05, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#2a1810" roughness={0.95} />
          </mesh>
            </>
          )}
          {/* Bulb disk */}
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 12]} />
            <meshStandardMaterial
              ref={(m) => {
                matRefs.current[i] = m;
              }}
              color="#f4d8a0"
              emissive="#f4c478"
              emissiveIntensity={0.7}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0, 0.1, 0]}
            color="#f4d8a0"
            intensity={0.18}
            distance={1.5}
            decay={2}
          />
        </group>
      ))}
    </>
  );
};

// FloorMist — subtle additive layer di low y, slow rotation, atmospheric
// depth. Restored more visible drpd drought.
const FloorMist = ({ restored }) => {
  const meshRef = useRef();
  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.z = state.clock.elapsedTime * 0.04;
  });
  return (
    <mesh ref={meshRef} position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[1.5, 7, 48]} />
      <meshBasicMaterial
        color={restored ? '#d4a878' : '#6a5848'}
        transparent
        opacity={restored ? 0.05 : 0.03}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
};

// PosterFrame — wall-mounted poster (no rope, mounted on wall surface).
// Frame + photo + title strip. Replace HangingBanner.
const POSTER_W = 1.7;
const POSTER_H = 2.4;
const POSTER_PHOTO_H = 1.6;

const PosterTexture = ({ src }) => {
  const texture = useLoader(THREE.TextureLoader, src);
  return (
    <meshStandardMaterial
      map={texture}
      roughness={0.9}
      side={THREE.DoubleSide}
    />
  );
};

const PosterPlaceholder = () => (
  <meshStandardMaterial
    color="#3a2818"
    roughness={1}
    side={THREE.DoubleSide}
  />
);

const PosterFrame = ({ entry, index, restored, hovered, onClick, onHover, onUnhover, flipRef }) => {
  const innerRef = useRef();
  const frameMatRef = useRef();
  const labelRef = useRef();
  const pos = WALL_POSITIONS[index % WALL_POSITIONS.length];
  const cat = KEBAIKAN_CATEGORIES.find((c) => c.id === entry.category);

  useFrame((_, delta) => {
    if (!innerRef.current) return;
    const factor = Math.min(delta * 8, 1);
    // Subtle "lift" forward (positive local z) saat hover — kerasa
    // mendekat ke viewer tanpa fly off wall.
    const targetZ = hovered ? 0.06 : 0;
    innerRef.current.position.z = lerp(innerRef.current.position.z, targetZ, factor);
    // Balik kartu saat slot berganti entri (PosterSlot): poster dipipihkan
    // ke tepi lalu dibuka lagi; label HTML ikut memudar.
    if (flipRef) {
      const f = flipRef.current;
      const eased = f * f * (3 - 2 * f);
      innerRef.current.scale.x = Math.max(0.001, 1 - eased);
      if (labelRef.current) labelRef.current.style.opacity = String(1 - eased);
    }
    if (frameMatRef.current) {
      const targetEm = hovered && restored ? 0.4 : restored ? 0.12 : 0;
      frameMatRef.current.emissiveIntensity = lerp(
        frameMatRef.current.emissiveIntensity,
        targetEm,
        factor,
      );
    }
  });

  return (
    <group position={[pos.x, pos.y, pos.z]} rotation={[0, pos.ry, 0]}>
      <group
        ref={innerRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover?.();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onUnhover?.();
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
      >
        {/* Frame backing — wood plate slightly larger than poster */}
        <mesh position={[0, 0, 0]}>
          <townBoxGeometry args={[POSTER_W + 0.18, POSTER_H + 0.18, 0.05]} />
          <meshStandardMaterial
            ref={frameMatRef}
            color="#5a3a20"
            emissive="#a87848"
            emissiveIntensity={restored ? 0.12 : 0}
            roughness={0.9}
          />
        </mesh>
        {/* Inner mat — light cream behind photo, restored only */}
        {restored && (
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[POSTER_W, POSTER_H]} />
            <meshStandardMaterial
              color="#d4c8a0"
              roughness={0.95}
            />
          </mesh>
        )}
        {/* Photo panel — atas */}
        <mesh position={[0, (POSTER_H - POSTER_PHOTO_H) / 2 - 0.05, 0.05]}>
          <planeGeometry args={[POSTER_W - 0.2, POSTER_PHOTO_H]} />
          {entry.proofUrl ? (
            <Suspense fallback={<PosterPlaceholder />}>
              <PosterTexture src={entry.proofUrl} />
            </Suspense>
          ) : (
            <PosterPlaceholder />
          )}
        </mesh>
        {/* Title strip — bawah, lighter background di restored */}
        <mesh position={[0, -(POSTER_H - 0.7) / 2 + 0.05, 0.05]}>
          <planeGeometry args={[POSTER_W - 0.2, 0.65]} />
          <meshStandardMaterial
            color={restored ? '#e8dcb0' : '#5a4838'}
            roughness={0.9}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* HTML label di title strip */}
        <Html
          position={[0, -(POSTER_H - 0.7) / 2 + 0.05, 0.07]}
          center
          distanceFactor={4}
          occlude={false}
        >
          <div
            ref={labelRef}
            className="pointer-events-none select-none text-center"
            style={{ width: '170px' }}
          >
            {cat && (
              <div
                className="text-[10px] uppercase tracking-[0.2em] mb-0.5"
                style={{ color: restored ? '#7a4820' : '#a87848' }}
              >
                {cat.label}
              </div>
            )}
            <div
              className="text-xs leading-tight"
              style={{
                color: restored ? '#2a1810' : '#d4c8a0',
                fontFamily: '"Fraunces Variable", serif',
                fontStyle: 'italic',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {entry.title}
            </div>
          </div>
        </Html>
      </group>
    </group>
  );
};

// Tiap slot dinding bergiliran menampilkan entrinya (slot j: entri j,
// j+6, j+12, ...) dengan balik kartu. Dulu entri ke-7 dst. ditaruh di slot
// yang sama (index % 6): dua poster dan dua label HTML saling tindih dan
// berkedip (z-fighting). Giliran berhenti selama poster di-hover, jadi
// klik selalu membuka poster yang sedang terlihat.
const POSTER_CYCLE_S = 9;
const POSTER_FLIP_S = 0.7;

const PosterSlot = ({ slotIdx, slotEntries, restored, hoveredId, onBannerHover, onBannerClick }) => {
  const [shown, setShown] = useState(0);
  const flipRef = useRef(0);
  const phaseRef = useRef('idle');
  // Mulai berselang supaya keenam slot tidak berbalik bersamaan.
  const timerRef = useRef(-slotIdx * 1.5);
  const entry = slotEntries[shown % slotEntries.length];
  const hovered = hoveredId === entry.id;

  useFrame((_, delta) => {
    if (slotEntries.length < 2) return;
    if (phaseRef.current === 'idle') {
      if (hovered) return;
      timerRef.current += delta;
      if (timerRef.current >= POSTER_CYCLE_S) {
        timerRef.current = 0;
        phaseRef.current = 'out';
      }
      return;
    }
    const step = Math.min(delta, 0.1) / (POSTER_FLIP_S / 2);
    if (phaseRef.current === 'out') {
      flipRef.current = Math.min(1, flipRef.current + step);
      if (flipRef.current >= 1) {
        phaseRef.current = 'in';
        setShown((k) => (k + 1) % slotEntries.length);
      }
    } else {
      flipRef.current = Math.max(0, flipRef.current - step);
      if (flipRef.current <= 0) phaseRef.current = 'idle';
    }
  });

  return (
    <PosterFrame
      key={entry.id}
      entry={entry}
      index={slotIdx}
      restored={restored}
      hovered={hovered}
      flipRef={flipRef}
      onHover={() => onBannerHover(entry.id)}
      onUnhover={() => onBannerHover(null)}
      onClick={() => onBannerClick(entry)}
    />
  );
};

// PlaceholderFrame — empty slot di walls untuk donasi yg belum ada.
// Muncul di slot WALL_POSITIONS yg gak ke-fill sama KEBAIKAN_ENTRIES.
// Restored only (drought walls terlalu gelap untuk visible). Signal
// "ruang ini disediain untuk sorotan baru".
const PlaceholderFrame = ({ slotIdx, restored }) => {
  const pos = WALL_POSITIONS[slotIdx];
  if (!pos) return null;
  return (
    <group position={[pos.x, pos.y, pos.z]} rotation={[0, pos.ry, 0]}>
      {/* Frame backing — muted wood, transparent */}
      <mesh position={[0, 0, 0]}>
        <townBoxGeometry args={[POSTER_W + 0.18, POSTER_H + 0.18, 0.04]} />
        <meshStandardMaterial
          color={restored ? '#5a3a20' : '#3a2818'}
          roughness={0.9}
          transparent
          opacity={restored ? 0.55 : 0.7}
        />
      </mesh>
      {/* Inner panel — muted, dashed-style hint */}
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[POSTER_W - 0.05, POSTER_H - 0.05]} />
        <meshStandardMaterial
          color={restored ? '#b8a888' : '#5a4838'}
          emissive={restored ? '#3a2818' : '#1a1008'}
          emissiveIntensity={restored ? 0.08 : 0.18}
          roughness={0.95}
          transparent
          opacity={restored ? 0.6 : 0.7}
        />
      </mesh>
      {/* HTML label — placeholder text */}
      <Html
        position={[0, 0, 0.05]}
        center
        distanceFactor={4}
        occlude={false}
      >
        <div
          className="pointer-events-none select-none text-center"
          style={{ width: 140 }}
        >
          <div
            className="text-[10px] uppercase tracking-[0.3em] mb-1"
            style={{
              color: restored ? '#7a4820' : '#c8a878',
              opacity: 0.7,
            }}
          >
            Slot kosong
          </div>
          <div
            className="text-xs leading-tight"
            style={{
              color: restored ? '#3a2818' : '#e8d4a8',
              fontFamily: '"Fraunces Variable", serif',
              fontStyle: 'italic',
              opacity: 0.8,
            }}
          >
            Sorotan berikutnya
          </div>
          <div
            className="text-[7px] mt-1.5 tracking-wider"
            style={{
              color: restored ? '#7a4820' : '#a87848',
              opacity: 0.55,
            }}
          >
            ··· nungguin diisi
          </div>
        </div>
      </Html>
    </group>
  );
};

// SceneLights — ambient + key directional. Restored: warm cream tone
// brighter overall. Drought: dim warm brown but cukup visible untuk
// pengunjung baca konten + lihat layout.
const SceneLights = ({ restored }) => (
  <>
    <ambientLight
      intensity={restored ? 0.7 : 0.7}
      color={restored ? '#f4d8a8' : '#a07058'}
    />
    <directionalLight
      position={[6, 10, 6]}
      intensity={restored ? 0.65 : 0.65}
      color={restored ? '#f4e0b8' : '#d8a888'}
    />
    {/* Fill light dari depan biar wall + posters kebaca */}
    <directionalLight
      position={[0, 5, 8]}
      intensity={restored ? 0.4 : 0.5}
      color={restored ? '#e8d4a8' : '#a87858'}
    />
    {/* Hemispheric ambient — kasih warm sky tint dari atas + dark floor
        bouncenya ke bawah */}
    <hemisphereLight
      color={restored ? '#f4d8a0' : '#c89070'}
      groundColor={restored ? '#a87848' : '#4a3020'}
      intensity={restored ? 0.4 : 0.45}
    />
  </>
);

// FlyInCamera — intro animation top-down ke front viewing position
const FlyInCamera = ({ onComplete }) => {
  const { camera } = useThree();
  const elapsedRef = useRef(0);
  const doneRef = useRef(false);
  useFrame((_, delta) => {
    if (doneRef.current) return;
    elapsedRef.current = Math.min(elapsedRef.current + delta, FLY_IN_DURATION);
    const t = elapsedRef.current / FLY_IN_DURATION;
    const eased = 1 - Math.pow(1 - t, 3);
    camera.position.x = lerp(CAMERA_START[0], CAMERA_END[0], eased);
    camera.position.y = lerp(CAMERA_START[1], CAMERA_END[1], eased);
    camera.position.z = lerp(CAMERA_START[2], CAMERA_END[2], eased);
    camera.lookAt(ORBIT_TARGET[0], ORBIT_TARGET[1], ORBIT_TARGET[2]);
    if (t >= 1 && !doneRef.current) {
      doneRef.current = true;
      onComplete?.();
    }
  });
  return null;
};

const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-black text-white/50 text-sm">
    Memuat pameran...
  </div>
);

// ============================================================
// Main scene composition
// ============================================================

const Scene = ({
  restored,
  isMobile,
  flyInActive,
  hoveredBannerId,
  onBannerHover,
  onBannerClick,
  onFlyInComplete,
}) => {
  const entries = KEBAIKAN_ENTRIES;
  // Entri dibagi ke slot dinding: slot j memegang entri j, j+6, j+12, ...
  const posterSlots = useMemo(
    () =>
      WALL_POSITIONS.map((_, j) =>
        entries.filter((_, i) => i % WALL_POSITIONS.length === j),
      ).filter((list) => list.length > 0),
    [entries],
  );
  const controlsRef = useRef();
  const idleTimerRef = useRef();
  const [autoRotate, setAutoRotate] = useState(false);
  const camera = useThree((st) => st.camera);
  const [isiReady, setIsiReady] = useState(false);

  // Dev: window.__sorotanCam([x, y, z], [tx, ty, tz]) membingkai kamera
  // (tanpa batas jarak orbit) untuk membandingkan model.
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__sorotanCam = (pos, target = ORBIT_TARGET) => {
      const c = controlsRef.current;
      setAutoRotate(false);
      if (c) {
        c.minDistance = 0.3;
        c.maxDistance = 60;
        c.target.set(...target);
      }
      camera.position.set(...pos);
      camera.lookAt(...target);
      c?.update();
    };
    return () => {
      delete window.__sorotanCam;
    };
  }, [camera]);

  // Idle auto-rotate: setelah 6 detik user gak interact, kamera pelan
  // berputar. Resume manual control begitu user drag/zoom/touch.
  useEffect(() => {
    if (flyInActive) return undefined;
    const controls = controlsRef.current;
    if (!controls) return undefined;
    const armIdle = () => {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => setAutoRotate(true), 6000);
    };
    const onStart = () => {
      setAutoRotate(false);
      clearTimeout(idleTimerRef.current);
    };
    const onEnd = () => {
      armIdle();
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    armIdle();
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      clearTimeout(idleTimerRef.current);
    };
  }, [flyInActive]);

  // Pause auto-rotate saat user hover banner (kerasa weird kalau kamera
  // muter sambil user fokus baca poster).
  useEffect(() => {
    if (hoveredBannerId && autoRotate) setAutoRotate(false);
  }, [hoveredBannerId, autoRotate]);

  return (
    <BakedIsi.Provider value={restored && isiReady}>
      <NightSky restored={restored} />
      <SceneLights restored={restored} />
      <ExhibitionFloor restored={restored} />
      <FloorMist restored={restored} />
      <Moon restored={restored} />
      <DistantCitySilhouette restored={restored} />
      <CobblePath restored={restored} />
      <BakedPropsProvider name="sorotan-lentera" normal={false} enabled={restored}>
        <IshiDoroLanterns restored={restored} />
      </BakedPropsProvider>
      <PlazaStatue restored={restored} />
      <SakeBarrels restored={restored} />
      <PerformanceEquipment restored={restored} />
      <Hanamichi restored={restored} />
      <EntranceColumns restored={restored} />
      <Torii restored={restored} />
      <MonBanners restored={restored} />
      {restored && (
        <ModelBoundary name="Isi Panggung Sorotan" fallback={null}>
          <Suspense fallback={null}>
            <IsiModel onReady={setIsiReady} />
          </Suspense>
        </ModelBoundary>
      )}
      {restored ? (
        // Pulih: lantai, dinding dan balok dari Blender
        // (scripts/blender/sorotan.py) dengan cahaya terpanggang; versi
        // JSX lama jadi cadangan kalau model gagal dimuat.
        <ModelBoundary name="Panggung Sorotan" fallback={<LegacyShell restored />}>
          <Suspense fallback={<LegacyShell restored />}>
            <BakedShell name="sorotan" brightness={SOROTAN_SHELL_BRIGHTNESS} />
          </Suspense>
        </ModelBoundary>
      ) : (
        <LegacyShell restored={false} />
      )}
      <WallCracks restored={restored} />
      <BakedPropsProvider name="sorotan-lentera" normal={false} enabled={restored}>
        <AndonLanterns restored={restored} />
        <BonboriLanterns restored={restored} />
      </BakedPropsProvider>
      <WallMedallions restored={restored} />
      <MatsubameBackdrop restored={restored} />
      <CeilingTrackLights restored={restored} />
      <AisleFloorLights restored={restored} />
      <DroughtDebris restored={restored} />
      <PanggungDais restored={restored} />
      <StageCurtainSwag restored={restored} />
      <DaisFootlights restored={restored} />
      <DaisStepLight restored={restored} />
      <StageLectern restored={restored} />
      <TaikoDrum restored={restored} />
      <VolumetricBeams restored={restored} />
      {restored && <StageDustMotes count={isMobile ? 12 : 24} />}
      <AudienceKursi restored={restored} />
      <WargaPanggung restored={restored} />
      <ViewingBench restored={restored} z={2.8} showBooks={true} />
      <ViewingBench restored={restored} z={4.2} showBooks={false} />
      {posterSlots.map((slotEntries, j) => (
        <PosterSlot
          key={`poster-slot-${j}`}
          slotIdx={j}
          slotEntries={slotEntries}
          restored={restored}
          hoveredId={hoveredBannerId}
          onBannerHover={onBannerHover}
          onBannerClick={onBannerClick}
        />
      ))}
      {/* Placeholder frames untuk slot WALL_POSITIONS yg belum kepake.
          Signal "ruang ini disediain untuk sorotan baru". */}
      {Array.from({
        length: Math.max(0, WALL_POSITIONS.length - entries.length),
      }).map((_, i) => (
        <PlaceholderFrame
          key={`placeholder-${i}`}
          slotIdx={entries.length + i}
          restored={restored}
        />
      ))}
      {flyInActive && <FlyInCamera onComplete={onFlyInComplete} />}
      <OrbitControls
        ref={controlsRef}
        target={ORBIT_TARGET}
        enabled={!flyInActive}
        enablePan={false}
        enableZoom
        minDistance={5}
        maxDistance={isMobile ? 24 : 22}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 1.9}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        autoRotate={autoRotate && !flyInActive}
        autoRotateSpeed={0.3}
      />
      <JedaPutarSaatBicara controlsRef={controlsRef} />
    </BakedIsi.Provider>
  );
};

// ============================================================
// HTML overlays
// ============================================================

const ProofLightbox = ({ images, index, entryTitle, onClose, onPrev, onNext, onSelect }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') onNext();
      else if (e.key === 'ArrowLeft') onPrev();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, onPrev, onNext]);

  if (!images || images.length === 0) return null;
  const total = images.length;
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 backdrop-blur-sm panggung-lightbox-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <img
        key={images[index]}
        src={images[index]}
        alt={`Foto ${index + 1} dari ${total} — ${entryTitle}`}
        className="max-w-[92vw] max-h-[80vh] object-contain rounded-md shadow-2xl panggung-lightbox-img-in"
        onClick={(e) => e.stopPropagation()}
      />
      <div className="fixed top-5 left-5 text-amber-200/55 text-[10px] uppercase tracking-[0.3em] pointer-events-none">
        Foto {index + 1} / {total}
      </div>
      <div
        className="fixed top-5 left-1/2 -translate-x-1/2 text-amber-100/85 text-sm italic pointer-events-none whitespace-nowrap max-w-[60vw] overflow-hidden text-ellipsis"
        style={{ fontFamily: '"Fraunces Variable", serif' }}
      >
        {entryTitle}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      </button>
      {total > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPrev(); }}
            aria-label="Sebelumnya"
            className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onNext(); }}
            aria-label="Berikutnya"
            className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {images.map((_, i) => (
              <button
                key={`dot-${i}`}
                type="button"
                onClick={() => onSelect?.(i)}
                aria-label={`Foto ${i + 1}`}
                className={`transition-all rounded-full ${
                  i === index ? 'w-6 h-1.5 bg-amber-200/90' : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const STATUS_LABEL = {
  proposed: { label: 'Diusulkan', tone: 'bg-white/10 text-white/65 border-white/20' },
  approved: { label: 'Disetujui', tone: 'bg-amber-300/15 text-amber-200/85 border-amber-300/40' },
  executed: { label: 'Terlaksana', tone: 'bg-emerald-400/15 text-emerald-200/90 border-emerald-300/40' },
};

const DonationOverlay = ({ entry, onClose, onOpenLightbox }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!entry) return null;
  const cat = KEBAIKAN_CATEGORIES.find((c) => c.id === entry.category);
  const status = STATUS_LABEL[entry.status] || STATUS_LABEL.proposed;
  const amountLabel = formatRupiah(entry.amount);
  const dateLabel = formatDate(entry.executedAt || entry.proposedAt);
  const images = Array.isArray(entry.gallery) && entry.gallery.length > 0
    ? entry.gallery
    : entry.proofUrl
      ? [entry.proofUrl]
      : [];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center px-4 pb-6 pt-20 panggung-lightbox-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="donation-overlay-title"
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />
      <div
        className="relative w-full max-w-2xl max-h-full overflow-y-auto rounded-2xl border border-amber-200/15 bg-[#1a1410]/95 shadow-2xl panggung-lightbox-img-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-white/15 text-white/85 flex items-center justify-center transition"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>
        {images.length > 0 && (
          <button
            type="button"
            onClick={() => onOpenLightbox(0)}
            className="block w-full aspect-[16/9] overflow-hidden bg-black/40 relative"
            aria-label="Lihat foto bukti"
          >
            <img
              src={images[0]}
              alt={`Sorotan ${entry.title}`}
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02]"
            />
            {images.length > 1 && (
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm text-[10px] uppercase tracking-[0.2em] text-amber-100/85">
                <i className="ri-image-line text-xs" />
                {images.length} foto
              </span>
            )}
            <span
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{ boxShadow: 'inset 0 0 56px rgba(0,0,0,0.6)' }}
            />
            {cat && (
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-[10px] uppercase tracking-[0.2em] text-amber-100/90 border border-amber-200/25">
                <i className={`${cat.icon} text-xs`} />
                {cat.label}
              </span>
            )}
          </button>
        )}
        <div className="px-6 py-6 md:px-8 md:py-8">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] border ${status.tone}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-70" />
              {status.label}
            </span>
            {dateLabel && (
              <span className="text-[10px] uppercase tracking-[0.25em] text-amber-200/55">
                {dateLabel}
              </span>
            )}
          </div>
          <h2
            id="donation-overlay-title"
            className="text-2xl sm:text-3xl text-white mb-4 leading-tight"
            style={{
              fontFamily: '"Fraunces Variable", serif',
              fontStyle: 'italic',
            }}
          >
            {entry.title}
          </h2>
          {entry.description && (
            <p
              className="text-sm sm:text-base text-white/75 leading-relaxed mb-5"
              style={{ fontFamily: '"Fraunces Variable", serif' }}
            >
              {entry.description}
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 mb-5 pt-5 border-t border-white/10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-1">
                Kontributor
              </p>
              <p className="text-sm text-white/85 inline-flex items-center gap-1.5">
                <i className="ri-user-heart-line text-amber-200/65" />
                {entry.contributorCredit || 'Anonim'}
              </p>
            </div>
            {entry.recipient && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-1">
                  Penerima
                </p>
                <p className="text-sm text-white/85">{entry.recipient}</p>
              </div>
            )}
            {amountLabel && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-1">
                  Nilai
                </p>
                <p className="text-sm text-amber-100/90 tabular-nums">
                  {amountLabel}
                </p>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="pt-5 border-t border-white/10">
              <p className="text-[10px] uppercase tracking-[0.25em] text-white/40 mb-3">
                Foto bukti ({images.length})
              </p>
              <div className="grid grid-cols-4 gap-2">
                {images.map((img, i) => (
                  <button
                    key={`thumb-${i}`}
                    type="button"
                    onClick={() => onOpenLightbox(i)}
                    className="aspect-square overflow-hidden rounded-md bg-black/40 hover:ring-2 hover:ring-amber-200/50 transition-all"
                    aria-label={`Foto ${i + 1}`}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${i + 1}`}
                      className="w-full h-full object-cover transition-transform hover:scale-110"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Header = ({ restored }) => (
  <div className="absolute top-4 left-4 right-4 z-10 flex items-start justify-between pointer-events-none">
    <Link
      to="/armeniacaTown/peta"
      className="pointer-events-auto inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/55 hover:text-white/85 transition px-3 py-2 rounded-full bg-black/40 backdrop-blur-sm border border-white/10"
    >
      <span aria-hidden="true">←</span> Balik ke peta
    </Link>
    {/* mt-12: di bawah slider suara (AmbientAudio top-right), bukan di belakangnya. */}
    <div className="text-right pointer-events-none mt-12">
      <div
        className="text-[10px] uppercase tracking-[0.3em]"
        style={{ color: restored ? '#f4d8a0' : '#c8a060' }}
      >
        {restored ? 'Lampu nyala' : 'Hancur lebur'}
      </div>
      <div
        className="text-base sm:text-lg text-white mt-0.5"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        Panggung Terbuka
      </div>
    </div>
  </div>
);

// Di atas PetakQuickNav (fixed bottom-5), supaya tidak bertumpuk.
const FooterHint = ({ entriesCount, restored }) => (
  <div className="absolute bottom-[4.5rem] left-1/2 -translate-x-1/2 z-10 max-w-[92vw] pointer-events-none">
    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/45 backdrop-blur-sm border border-white/10 text-[10px] uppercase tracking-[0.3em] text-white/55">
      <i className="ri-image-line text-amber-200/65" />
      <span>{entriesCount} sorotan</span>
      <span className="opacity-40">·</span>
      <span>Klik poster untuk detail</span>
      <span className="opacity-40">·</span>
      <span>Sapa warga</span>
      {!restored && (
        <>
          <span className="opacity-40">·</span>
          <span className="text-amber-200/70">Drought</span>
        </>
      )}
    </div>
  </div>
);

// ============================================================
// Page
// ============================================================

const TamanPanggungSorotan = ({ restored = false }) => {
  const isMobile = useIsMobile();
  const [flyInActive, setFlyInActive] = useState(true);
  const [hoveredBannerId, setHoveredBannerId] = useState(null);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [lightbox, setLightbox] = useState({ images: null, index: 0, title: '' });

  const handleFlyInComplete = useCallback(() => setFlyInActive(false), []);

  const handleBannerHover = useCallback((id) => {
    setHoveredBannerId(id);
  }, []);

  const handleBannerClick = useCallback((entry) => {
    if (flyInActive) return;
    setSelectedEntry(entry);
  }, [flyInActive]);

  const handleOverlayClose = useCallback(() => setSelectedEntry(null), []);

  const handleOpenLightbox = useCallback((startIdx) => {
    if (!selectedEntry) return;
    const imgs = Array.isArray(selectedEntry.gallery) && selectedEntry.gallery.length > 0
      ? selectedEntry.gallery
      : selectedEntry.proofUrl
        ? [selectedEntry.proofUrl]
        : [];
    setLightbox({ images: imgs, index: startIdx, title: selectedEntry.title });
  }, [selectedEntry]);

  const handleLightboxClose = useCallback(() => {
    setLightbox({ images: null, index: 0, title: '' });
  }, []);
  const handleLightboxNext = useCallback(() => {
    setLightbox((prev) => {
      if (!prev.images || prev.images.length <= 1) return prev;
      return { ...prev, index: (prev.index + 1) % prev.images.length };
    });
  }, []);
  const handleLightboxPrev = useCallback(() => {
    setLightbox((prev) => {
      if (!prev.images || prev.images.length <= 1) return prev;
      return { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length };
    });
  }, []);
  const handleLightboxSelect = useCallback((i) => {
    setLightbox((prev) => (prev.images ? { ...prev, index: i } : prev));
  }, []);

  return (
    <>
      <Seo
        {...PAGES.townR5}
        title={`Panggung Terbuka${restored ? ' (Pulih)' : ''} · ArmeniacaTown`}
      />
      <RotateRecommendation />
      <div
        className="relative w-full h-[100dvh] overflow-hidden select-none"
        style={{ background: restored ? '#1f1208' : '#150f0a' }}
      >
        <Suspense fallback={<SceneFallback />}>
          <Canvas
            camera={{ fov: 42, position: CAMERA_START, near: 0.1, far: 200 }}
            dpr={isMobile ? [1, 1] : [1, 2]}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
            onCreated={({ camera, gl }) => {
              camera.lookAt(ORBIT_TARGET[0], ORBIT_TARGET[1], ORBIT_TARGET[2]);
              gl.toneMappingExposure = 1.4;
            }}
          >
            {/* Revamp: bayangan lembut otomatis (desktop). */}
            {!isMobile && <RoomShadows intensity={0.55} maxCasterSize={4} />}
            <Scene
              restored={restored}
              isMobile={isMobile}
              flyInActive={flyInActive}
              hoveredBannerId={hoveredBannerId}
              onBannerHover={handleBannerHover}
              onBannerClick={handleBannerClick}
              onFlyInComplete={handleFlyInComplete}
            />
            {!isMobile && (
              <EffectComposer multisampling={4}>
                {/* Revamp: AO kontak supaya benda menapak. */}
                <N8AO halfRes aoRadius={0.8} distanceFalloff={0.9} intensity={1.7} color="#1c0f08" />
                <Bloom
                  intensity={0.55}
                  luminanceThreshold={0.74}
                  luminanceSmoothing={0.4}
                  mipmapBlur
                />
                <Vignette eskil={false} offset={0.3} darkness={0.8} />
                <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              </EffectComposer>
            )}
            {import.meta.env.DEV && <Stats />}
          </Canvas>
        </Suspense>
        <Header restored={restored} />
        <FooterHint entriesCount={KEBAIKAN_ENTRIES.length} restored={restored} />
        <AmbientAudio position="top-right" />
        <TownPageFade />
        <PetakQuickNav currentId="r5" />
        <DonationOverlay
          entry={selectedEntry}
          onClose={handleOverlayClose}
          onOpenLightbox={handleOpenLightbox}
        />
        {lightbox.images && (
          <ProofLightbox
            images={lightbox.images}
            index={lightbox.index}
            entryTitle={lightbox.title}
            onClose={handleLightboxClose}
            onPrev={handleLightboxPrev}
            onNext={handleLightboxNext}
            onSelect={handleLightboxSelect}
          />
        )}
        <style>{`
          @keyframes panggungLightboxIn { 0% { opacity: 0; } 100% { opacity: 1; } }
          @keyframes panggungLightboxImgIn { 0% { opacity: 0; transform: scale(0.96); } 100% { opacity: 1; transform: scale(1); } }
          .panggung-lightbox-in { animation: panggungLightboxIn 280ms ease-out; }
          .panggung-lightbox-img-in { animation: panggungLightboxImgIn 360ms ease-out; }
        `}</style>
      </div>
    </>
  );
};

export default TamanPanggungSorotan;
