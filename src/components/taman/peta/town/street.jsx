/**
 * Peta — Perabot jalan: jalan batu, lentera batu, lampu untai, kios pasar, bangku, peti, sumur, lonceng, penunjuk arah dan jejak.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MAP_THRESHOLDS } from '../constants';
import {
  disposeSet,
  festivalBodyMaterial,
  festivalBronzeMaterial,
  festivalGlowMaterial,
  shoroGeometry,
  stallGeometry,
} from './festivalKit';
import { stoneLanternGeometries } from '../../kit/stoneLantern';
import { BakedPiece } from '../../kit/BakedProps';
import { benchGeometry, crateGeometry, foldingChairGeometry } from '../../kit/streetFurniture';

// WaterWell — communal village well, stone circular base + wooden
// roof on 4 posts + bucket gantung dari rope. Reveal di m6 (telaga
// pulih = air kembali available, well bisa dipakai).
export const WaterWell = ({ count }) => {
  const bucketRef = useRef();
  useFrame((state) => {
    if (!bucketRef.current) return;
    const t = state.clock.elapsedTime;
    // Subtle sway gentle
    bucketRef.current.rotation.z = Math.sin(t * 0.5) * 0.08;
  });
  if (count < MAP_THRESHOLDS.r3Restore) return null;
  // Safe position — between Telaga (-7,-1) and AirMancur (-3,3.5),
  // di belakang CenterTree zone. Avoid landmark exclusions.
  return (
    <group position={[-5.5, 0, 2.5]} rotation={[0, 0.4, 0]}>
      <BakedPiece name="Sumur">
      {/* Stone base — circular well rim */}
      <mesh position={[0, 0.2, 0]}>
        <townCylinderGeometry args={[0.45, 0.5, 0.4, 12]} />
        <meshStandardMaterial color="#7a6850" roughness={1} />
      </mesh>
      {/* 4 corner posts */}
      {[
        { x: -0.4, z: -0.4 },
        { x: 0.4, z: -0.4 },
        { x: -0.4, z: 0.4 },
        { x: 0.4, z: 0.4 },
      ].map((p, i) => (
        <mesh key={`well-post-${i}`} position={[p.x, 0.85, p.z]}>
          <townCylinderGeometry args={[0.04, 0.045, 1.3, 5]} />
          <meshStandardMaterial color="#5a3a20" roughness={0.95} />
        </mesh>
      ))}
      {/* Roof — pyramid */}
      <mesh position={[0, 1.65, 0]}>
        <coneGeometry args={[0.65, 0.5, 4]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      {/* Cross beam horizontal — bucket hangs dari sini */}
      <mesh position={[0, 1.4, 0]}>
        <townBoxGeometry args={[0.95, 0.06, 0.06]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
      {/* Rope — vertical thin cylinder hanging */}
      <mesh position={[0, 0.9, 0]}>
        <townCylinderGeometry args={[0.01, 0.01, 0.95, 5]} />
        <meshStandardMaterial color="#5a4a30" roughness={0.95} />
      </mesh>
      </BakedPiece>
      {/* Inner dark water (or empty pit) */}
      <mesh position={[0, 0.38, 0]}>
        <townCylinderGeometry args={[0.34, 0.34, 0.02, 12]} />
        <meshStandardMaterial
          color="#1a1810"
          emissive="#2a3a48"
          emissiveIntensity={0.18}
          roughness={0.5}
        />
      </mesh>
      {/* Bucket — hangs at end of rope */}
      <group ref={bucketRef} position={[0, 0.5, 0]}>
        <BakedPiece name="Ember">
        <mesh>
          <townCylinderGeometry args={[0.085, 0.075, 0.12, 6]} />
          <meshStandardMaterial color="#5a3a20" roughness={0.95} />
        </mesh>
        {/* Bucket handle */}
        <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.012, 4, 8, Math.PI]} />
          <meshStandardMaterial color="#3a2418" roughness={0.9} />
        </mesh>
        </BakedPiece>
      </group>
    </group>
  );
};

// Shōrō kit (kota pulih): alas batu, empat tiang, atap kawara, bonshō
// perunggu dan kayu pemukul bertali. Lonceng bergoyang pelan; tiap ±38 s
// pemukul ditarik, dilepas, dan lonceng bergetar sebentar.
const STRIKE_PERIOD = 38;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const KitShoro = () => {
  const set = useMemo(() => shoroGeometry(), []);
  useEffect(() => () => disposeSet(set), [set]);
  const bell = useRef();
  const striker = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const c = (t + 14) % STRIKE_PERIOD;
    let a = Math.sin(t * 0.7) * 0.012;
    let ring = 0;
    if (c < 1.6) a = -0.32 * smooth(0, 1.6, c);
    else if (c < 1.9) {
      const k = (c - 1.6) / 0.3;
      a = -0.32 + 0.38 * k * k;
    } else if (c < 12) {
      const d = c - 1.9;
      a = 0.06 * Math.exp(-d * 2.2) * Math.cos(d * 9) + Math.sin(t * 0.7) * 0.012 * smooth(0, 4, d);
      ring = Math.exp(-d * 0.9);
    }
    if (striker.current) striker.current.rotation.x = a;
    if (bell.current) {
      bell.current.rotation.z = Math.sin(t * 0.3) * 0.006 + ring * 0.012 * Math.sin(t * 17);
      bell.current.rotation.x = ring * 0.03 * Math.sin(Math.max(0, c - 1.9) * 4.4);
    }
  });
  return (
    <group position={[2, 0, 4.5]} rotation={[0, -0.3, 0]}>
      <BakedPiece name="Shoro">
        <mesh geometry={set.body} material={festivalBodyMaterial()} />
      </BakedPiece>
      <group ref={bell} position={set.bellAt} userData={{ noBatch: true }}>
        <BakedPiece name="Lonceng">
          <mesh geometry={set.bell} material={festivalBronzeMaterial()} />
        </BakedPiece>
      </group>
      <group ref={striker} position={set.strikerAt} userData={{ noBatch: true }}>
        <BakedPiece name="Pemukul">
          <mesh geometry={set.striker} material={festivalBodyMaterial()} />
        </BakedPiece>
      </group>
    </group>
  );
};

// TownBell — bell tower mini di safe zone (between center and panggung
// area). Single post w/ traditional Japanese bell (bonshō style) +
// striker rod. Reveal di m65 (kota fungsional+panggung pulih).
// Kota pulih → shōrō kit; sebelum pulih tetap model lama.
export const TownBell = ({ count, purified = false }) => {
  const bellRef = useRef();
  useFrame((state) => {
    if (!bellRef.current) return;
    const t = state.clock.elapsedTime;
    // Subtle sway pelan
    bellRef.current.rotation.z = Math.sin(t * 0.3) * 0.025;
  });
  if (count < MAP_THRESHOLDS.r5Restore) return null;
  if (purified) return <KitShoro />;
  // Safe position — south interior, between Air Mancur and Gerbang area.
  // Avoid AirMancur (-3,3.5), Lorong (z=0..8 |x|<1.5)
  return (
    <group position={[2, 0, 4.5]} rotation={[0, -0.3, 0]}>
      {/* Base stone disc */}
      <mesh position={[0, 0.04, 0]}>
        <townCylinderGeometry args={[0.4, 0.45, 0.08, 10]} />
        <meshStandardMaterial color="#5a4838" roughness={1} />
      </mesh>
      {/* 2 main posts */}
      <mesh position={[-0.25, 0.9, 0]}>
        <townCylinderGeometry args={[0.05, 0.06, 1.8, 6]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
      <mesh position={[0.25, 0.9, 0]}>
        <townCylinderGeometry args={[0.05, 0.06, 1.8, 6]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
      {/* Top crossbeam */}
      <mesh position={[0, 1.75, 0]}>
        <townBoxGeometry args={[0.6, 0.08, 0.08]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      {/* Small roof cap */}
      <mesh position={[0, 1.85, 0]}>
        <townBoxGeometry args={[0.72, 0.05, 0.18]} />
        <meshStandardMaterial color="#2a1810" roughness={0.95} />
      </mesh>
      {/* Bell — bonshō style cylinder w/ rounded top */}
      <group ref={bellRef} position={[0, 1.45, 0]}>
        <mesh>
          <townCylinderGeometry args={[0.16, 0.18, 0.32, 10]} />
          <meshStandardMaterial
            color="#8a7028"
            emissive="#5a4818"
            emissiveIntensity={0.2}
            roughness={0.5}
            metalness={0.6}
          />
        </mesh>
        {/* Rounded top dome */}
        <mesh position={[0, 0.16, 0]}>
          <sphereGeometry args={[0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#7a5828"
            roughness={0.5}
            metalness={0.5}
          />
        </mesh>
        {/* Suspension loop */}
        <mesh position={[0, 0.26, 0]}>
          <torusGeometry args={[0.04, 0.012, 4, 8]} />
          <meshStandardMaterial color="#3a2418" roughness={0.5} />
        </mesh>
      </group>
      {/* Striker rod — horizontal log gantung dari side */}
      <mesh position={[0.45, 1.4, 0]} rotation={[0, 0, 0]}>
        <townCylinderGeometry args={[0.025, 0.025, 0.5, 6]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
      {/* Rope holding striker */}
      <mesh position={[0.7, 1.55, 0]} rotation={[0, 0, 0.2]}>
        <townCylinderGeometry args={[0.008, 0.008, 0.4, 5]} />
        <meshStandardMaterial color="#5a4a30" roughness={0.95} />
      </mesh>
    </group>
  );
};

// TownSignpost — wooden directional signpost di safe spot, dgn 3 arrow
// boards menunjuk ke landmark utama. Reveal di m5 (kota fungsional).
export const TownSignpost = ({ count }) => {
  if (count < MAP_THRESHOLDS.r4Restore) return null;
  // Safe position — di south interior, dekat lorong tapi gak nutupin
  return (
    <group position={[3, 0, 5.5]} rotation={[0, 0.4, 0]}>
      <BakedPiece name="PapanArah">
      {/* Vertical post */}
      <mesh position={[0, 0.8, 0]}>
        <townCylinderGeometry args={[0.04, 0.05, 1.6, 5]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
      {/* Top cap */}
      <mesh position={[0, 1.65, 0]}>
        <coneGeometry args={[0.06, 0.1, 4]} />
        <meshStandardMaterial color="#3a2418" roughness={0.9} />
      </mesh>
      {/* 3 arrow boards pointing different directions */}
      {[
        { y: 1.35, rotY: 0, color: '#8a6038' },
        { y: 1.15, rotY: 2.1, color: '#7a5028' },
        { y: 0.95, rotY: 4.2, color: '#9a7048' },
      ].map((arr, i) => (
        <group key={`arr-${i}`} position={[0, arr.y, 0]} rotation={[0, arr.rotY, 0]}>
          {/* Arrow board — rect with pointed end */}
          <mesh position={[0.18, 0, 0]}>
            <townBoxGeometry args={[0.32, 0.12, 0.025]} />
            <meshStandardMaterial color={arr.color} roughness={0.9} />
          </mesh>
          {/* Arrow tip — small triangle (4-sided cone) */}
          <mesh position={[0.36, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.07, 0.1, 3]} />
            <meshStandardMaterial color={arr.color} roughness={0.9} />
          </mesh>
          {/* Faux text strip dark */}
          <mesh position={[0.16, 0, 0.014]}>
            <planeGeometry args={[0.22, 0.025]} />
            <meshStandardMaterial color="#2a1810" roughness={1} />
          </mesh>
        </group>
      ))}
      </BakedPiece>
    </group>
  );
};

// MarketStall — single wooden stall with awning + counter + product
// baskets. Simple low-poly Japanese pasar booth. Used in cluster.
const MarketStall = ({ pos, rot = 0, awningColor = '#a83838' }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* 4 corner poles */}
    {[
      { x: -0.4, z: -0.3 },
      { x: 0.4, z: -0.3 },
      { x: -0.4, z: 0.3 },
      { x: 0.4, z: 0.3 },
    ].map((p, i) => (
      <mesh key={`pole-${i}`} position={[p.x, 0.5, p.z]}>
        <townCylinderGeometry args={[0.03, 0.035, 1, 5]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
    ))}
    {/* Top frame beams (4 sides) */}
    <mesh position={[0, 1, -0.3]}>
      <townBoxGeometry args={[0.85, 0.04, 0.04]} />
      <meshStandardMaterial color="#5a3a20" roughness={0.95} />
    </mesh>
    <mesh position={[0, 1, 0.3]}>
      <townBoxGeometry args={[0.85, 0.04, 0.04]} />
      <meshStandardMaterial color="#5a3a20" roughness={0.95} />
    </mesh>
    <mesh position={[-0.4, 1, 0]}>
      <townBoxGeometry args={[0.04, 0.04, 0.65]} />
      <meshStandardMaterial color="#5a3a20" roughness={0.95} />
    </mesh>
    <mesh position={[0.4, 1, 0]}>
      <townBoxGeometry args={[0.04, 0.04, 0.65]} />
      <meshStandardMaterial color="#5a3a20" roughness={0.95} />
    </mesh>
    {/* Awning roof — sloped panels */}
    <mesh position={[0, 1.1, 0]} rotation={[0.15, 0, 0]}>
      <townBoxGeometry args={[0.95, 0.04, 0.42]} />
      <meshStandardMaterial
        color={awningColor}
        emissive={awningColor}
        emissiveIntensity={0.18}
        roughness={0.85}
      />
    </mesh>
    {/* Counter table — front opening */}
    <mesh position={[0, 0.45, 0.32]}>
      <townBoxGeometry args={[0.85, 0.06, 0.1]} />
      <meshStandardMaterial color="#7a5028" roughness={0.9} />
    </mesh>
    {/* Counter legs (front) */}
    <mesh position={[-0.35, 0.22, 0.3]}>
      <townBoxGeometry args={[0.04, 0.4, 0.04]} />
      <meshStandardMaterial color="#5a3a20" roughness={0.95} />
    </mesh>
    <mesh position={[0.35, 0.22, 0.3]}>
      <townBoxGeometry args={[0.04, 0.4, 0.04]} />
      <meshStandardMaterial color="#5a3a20" roughness={0.95} />
    </mesh>
    {/* Product baskets on counter — 2 small woven bowls */}
    <mesh position={[-0.18, 0.52, 0.32]}>
      <townCylinderGeometry args={[0.08, 0.07, 0.06, 8]} />
      <meshStandardMaterial color="#9a7045" roughness={0.95} />
    </mesh>
    <mesh position={[0.18, 0.52, 0.32]}>
      <townCylinderGeometry args={[0.08, 0.07, 0.06, 8]} />
      <meshStandardMaterial color="#9a7045" roughness={0.95} />
    </mesh>
    {/* Products — 3 small apricots di kiri basket, 3 small dark items
        (sake bottles?) di kanan */}
    {[0, 1, 2].map((j) => {
      const angle = j * 2.1;
      return (
        <mesh
          key={`apk-${j}`}
          position={[
            -0.18 + Math.cos(angle) * 0.03,
            0.56,
            0.32 + Math.sin(angle) * 0.03,
          ]}
        >
          <sphereGeometry args={[0.025, 6, 5]} />
          <meshStandardMaterial color="#e89870" roughness={0.6} />
        </mesh>
      );
    })}
    {[0, 1, 2].map((j) => (
      <mesh
        key={`bot-${j}`}
        position={[0.18 + (j - 1) * 0.025, 0.58, 0.32]}
      >
        <townCylinderGeometry args={[0.012, 0.015, 0.06, 5]} />
        <meshStandardMaterial color="#3a2a10" roughness={0.85} />
      </mesh>
    ))}
    {/* Hanging lantern di pojok front (subtle warm) */}
    <mesh position={[0.4, 0.95, 0.32]}>
      <sphereGeometry args={[0.05, 8, 6]} />
      <meshStandardMaterial
        color="#f4d8a0"
        emissive="#f4c478"
        emissiveIntensity={0.45}
        roughness={0.5}
        toneMapped={false}
      />
    </mesh>
  </group>
);

// MarketStalls — 3 stalls dekat Lorong entry, formed mini pasar/bazaar.
// Reveal saat m65 (panggung restored, ekonomi kembali jalan).
// Positions clear dari AirMancur, Panggung, Lorong corridor.
const MARKET_STALL_DEFS = [
  { pos: [-1.5, 0, 6.5], rot: 0.3, color: '#a83838' },     // SW of lorong
  { pos: [3.5, 0, 7], rot: -0.5, color: '#7a3838' },       // SE, away from Panggung
  { pos: [-3, 0, 8.5], rot: 0.6, color: '#a85828' },       // S further, near Gerbang
];
// Kios pasar kit (kota pulih): tenda kanvas bergaris berjumbai, meja
// papan, peti buah, rak botol, dagangan gantung, lentera kecil.
const KitMarketStall = ({ pos, rot, idx, color }) => {
  const set = useMemo(() => stallGeometry(idx, color), [idx, color]);
  useEffect(() => () => disposeSet(set), [set]);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <BakedPiece name={`Kios${idx}`}>
        <mesh geometry={set.body} material={festivalBodyMaterial()} />
      </BakedPiece>
      <mesh geometry={set.glow} material={festivalGlowMaterial()} userData={{ noCast: true }} />
    </group>
  );
};

export const MarketStalls = ({ count, purified = false }) => {
  if (count < MAP_THRESHOLDS.r5Restore) return null;
  return (
    <>
      {MARKET_STALL_DEFS.map((s, i) =>
        purified ? (
          <KitMarketStall key={`stall-${i}`} pos={s.pos} rot={s.rot} idx={i} color={s.color} />
        ) : (
          <MarketStall
            key={`stall-${i}`}
            pos={s.pos}
            rot={s.rot}
            awningColor={s.color}
          />
        ),
      )}
    </>
  );
};

// WoodenBench — bangku taman kit (kit/streetFurniture.js): dua rangka
// samping, empat bilah dudukan dan tiga bilah sandaran miring, satu mesh
// berwarna per verteks. Nada 'natural' kayu jati muda, 'aged' bangku tua
// lebih gelap, 'painted' bilah krem aprikot dengan rangka besi (festival).
// Posisi & rotasi via props; threshold via parent (WoodenBenches).
// Versi Blender (peta-jalan): Bangku/Kursi/Peti + nada (Natural, Aged, Painted).
const TONE_NAME = { natural: 'Natural', aged: 'Aged', painted: 'Painted' };
const CRATE_NAME = {
  'natural:': 'Peti',
  'aged:': 'PetiAged',
  'natural:oranges': 'PetiJeruk',
  'aged:oranges': 'PetiJerukAged',
  'natural:apples': 'PetiApel',
  'natural:greens': 'PetiSayur',
};
const WoodenBench = ({ pos, rot = 0, tone = 'natural' }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <BakedPiece name={`Bangku${TONE_NAME[tone]}`}>
      <mesh geometry={benchGeometry(tone)}>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
    </BakedPiece>
  </group>
);

// WOODEN_BENCH_DEFS — posisi distrategikan: depan Panggung (audience),
// jalan ke Aula (rest stop), pinggir Plaza (gathering), sebelum Gerbang
// (welcome). Rotasi `rot` arah menghadap (Y axis radian); 0 = back ke
// -Z, +PI/2 = back ke -X, dst. Bench `appearAt` tier:
//   4500 (r5 panggung): 2 audience benches depan Panggung
//   5500 (mid restore): 2 plaza benches
//   6500 (post r3 telaga): bangku telaga + 1 gerbang bench
const WOODEN_BENCH_DEFS = [
  // Tier A (4500) — audience seating depan Panggung (panggung di SE ~[5, 0, 5])
  { pos: [3.2, 0, 4.5], rot: Math.PI * 0.65, appearAt: 4500, tone: 'aged' },
  { pos: [4.5, 0, 3.2], rot: Math.PI * 0.55, appearAt: 4500, tone: 'aged' },
  // Tier B (5500) — plaza benches dekat air mancur (plaza center)
  { pos: [2.2, 0, -2.2], rot: Math.PI * 0.25, appearAt: 5500, tone: 'natural' },
  { pos: [-2.2, 0, -2.2], rot: -Math.PI * 0.25, appearAt: 5500, tone: 'natural' },
  // Tier C (6500) — sebelah Telaga (W) + welcome bench dekat Gerbang
  // Di luar kaki tanggul telaga (jari-jari ±2,1 dari [-7, 0, -1]),
  // menghadap air. Dulu [-6, 0, -1.5]: di dalam bibir silinder lama,
  // jadi cuma sandarannya yang menyembul seperti kotak kayu.
  { pos: [-4.75, 0, -1.55], rot: -Math.PI * 0.5, appearAt: 6500, tone: 'natural' },
  { pos: [-1.8, 0, 8.5], rot: Math.PI, appearAt: 6500, tone: 'painted' },
  { pos: [1.8, 0, 8.5], rot: Math.PI, appearAt: 6500, tone: 'painted' },
];

export const WoodenBenches = ({ count }) => {
  if (count < 4500) return null;
  return (
    <>
      {WOODEN_BENCH_DEFS.filter((b) => count >= b.appearAt).map((b, i) => (
        <WoodenBench key={`bench-${i}`} pos={b.pos} rot={b.rot} tone={b.tone} />
      ))}
    </>
  );
};

// FoldingChair — kursi lipat kit: kaki menyilang dilihat dari samping,
// dudukan dan sandaran berbilah. Common di event pasar / panggung outdoor.
const FoldingChair = ({ pos, rot = 0, tone = 'natural' }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <BakedPiece name={`Kursi${TONE_NAME[tone]}`}>
      <mesh geometry={foldingChairGeometry(tone)}>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
    </BakedPiece>
  </group>
);

// WoodenCrate — peti kayu berbilah dari kit (kit/streetFurniture.js):
// tiga bilah per sisi dengan celah, tiang sudut, lantai papan; tertutup
// (tutup papan + stempel) atau terbuka berisi buah/sayur (`fill`).
// Dulu kotak pejal dengan dua strip tipis, seperti kardus dari dekat.
const WoodenCrate = ({ pos, rot = 0, size = 0.4, tone = 'natural', fill = null }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <BakedPiece name={CRATE_NAME[`${tone}:${fill || ''}`] || '-'} scale={size / 0.4}>
      <mesh geometry={crateGeometry(tone, size, fill)}>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </mesh>
    </BakedPiece>
  </group>
);

// CrateStack — tumpukan 3 crates (2 di bawah + 1 di atas, pyramid).
// Slight rotation per crate biar kerasa "ditumpuk natural" bukan
// perfect aligned.
const CrateStack = ({ pos, rot = 0, tone = 'natural' }) => {
  const size = 0.4;
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {/* Bottom left crate */}
      <WoodenCrate pos={[-size * 0.55, 0, 0]} rot={0.08} size={size} tone={tone} />
      {/* Bottom right crate */}
      <WoodenCrate pos={[size * 0.55, 0, 0]} rot={-0.05} size={size} tone={tone} />
      {/* Top crate — slightly smaller, centered */}
      {/* Peti atas: terbuka, berisi hasil kebun (dulu kotak tertutup). */}
      <WoodenCrate
        pos={[0, size + 0.018, 0]}
        rot={0.12}
        size={size * 0.85}
        tone={tone === 'aged' ? 'natural' : 'aged'}
        fill={tone === 'aged' ? 'apples' : 'oranges'}
      />
    </group>
  );
};

// AMBIENT_PROP_DEFS — kursi lipat, kotak, tumpukan crate scattered
// around plaza/market/landmark. Tipe via `kind`. Threshold via
// `appearAt`. Posisi >=1.5 unit dari landmark mayor supaya gak
// ngeganggu click target.
const AMBIENT_PROP_DEFS = [
  // Folding chairs — extra audience seating depan Panggung (extra
  // overflow setelah benches), pasar area
  { kind: 'chair', pos: [3.5, 0, 5.5], rot: Math.PI * 0.6, appearAt: 5000, tone: 'painted' },
  { kind: 'chair', pos: [5.0, 0, 4.0], rot: Math.PI * 0.5, appearAt: 5000, tone: 'painted' },
  { kind: 'chair', pos: [-3.5, 0, 3.5], rot: Math.PI * 1.3, appearAt: 5500, tone: 'natural' },
  // Single crates scattered — depan pasar (delivery), pinggir gerbang
  { kind: 'crate', pos: [-4.2, 0, -3.5], rot: 0.3, appearAt: 5000, tone: 'natural', fill: 'oranges' },
  { kind: 'crate', pos: [4.5, 0, -3.8], rot: -0.4, appearAt: 5000, tone: 'aged' },
  { kind: 'crate', pos: [-2.5, 0, 8.2], rot: 0.6, appearAt: 6000, tone: 'natural', fill: 'greens' },
  // Crate stacks — clusters di pasar area, gerbang area
  { kind: 'stack', pos: [-5.0, 0, -4.5], rot: 0.2, appearAt: 5500, tone: 'natural' },
  { kind: 'stack', pos: [5.5, 0, -2.5], rot: -0.3, appearAt: 5500, tone: 'aged' },
  { kind: 'stack', pos: [2.8, 0, 9.2], rot: Math.PI * 0.1, appearAt: 7000, tone: 'natural' },
];

export const AmbientProps = ({ count }) => {
  if (count < 5000) return null;
  return (
    <>
      {AMBIENT_PROP_DEFS.filter((p) => count >= p.appearAt).map((p, i) => {
        if (p.kind === 'chair') {
          return <FoldingChair key={`prop-${i}`} pos={p.pos} rot={p.rot} tone={p.tone} />;
        }
        if (p.kind === 'crate') {
          return <WoodenCrate key={`prop-${i}`} pos={p.pos} rot={p.rot} tone={p.tone} fill={p.fill} />;
        }
        if (p.kind === 'stack') {
          return <CrateStack key={`prop-${i}`} pos={p.pos} rot={p.rot} tone={p.tone} />;
        }
        return null;
      })}
    </>
  );
};

// FootprintTrail — pair jejak alternate kiri-kanan dari start→end,
// opacity fade. Echo dari gersang storytelling — kerasa "ada
// perjalanan dari petak satu ke lainnya". Scale lebih kecil dari
// gersang krn peta overhead view, footprint kecil aja udah readable.
const PetaFootprintTrail = ({ start, end, count = 9 }) => {
  const [sx, , sz] = start;
  const [ex, , ez] = end;
  const dx = ex - sx;
  const dz = ez - sz;
  const angle = Math.atan2(dz, dx);
  const perpX = -Math.sin(angle);
  const perpZ = Math.cos(angle);
  const strideWidth = 0.07;
  const prints = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const cx = sx + dx * t;
    const cz = sz + dz * t;
    const opacity = 0.5 - t * 0.42;
    const sideSign = i % 2 === 0 ? 1 : -1;
    prints.push({
      x: cx + perpX * strideWidth * sideSign,
      z: cz + perpZ * strideWidth * sideSign,
      opacity,
    });
  }
  return (
    <>
      {prints.map((p, i) => (
        <mesh
          key={`peta-fp-${i}`}
          position={[p.x, 0.012, p.z]}
          rotation={[-Math.PI / 2, 0, -angle]}
        >
          <planeGeometry args={[0.16, 0.07]} />
          <meshStandardMaterial
            color="#150e08"
            roughness={1}
            transparent
            opacity={p.opacity}
          />
        </mesh>
      ))}
    </>
  );
};

// PathWaymarkers — small subtle glowing disc markers di sepanjang path
// center → telaga (dan center → gerbang utara). Beda intent dari
// footprints (personal trace memudar): waymarkers = wayfinding
// infrastructure "ini path official". Pulse subtle untuk gentle
// guidance feel. Coexist dgn footprints — dua layer storytelling:
// jejak orang + jalur peta itself.
//
// Purified: ganti palette dari amber dusty (#a87850) ke peach-bloom
// (#f4b090) + opacity baseline naik + radius dikit lebih lebar. Path
// kerasa "ditandain bunga" bukan cuma jejak debu.
const PathWaymarker = ({ pos, phase = 0, purified = false }) => {
  const matRef = useRef();
  useFrame((state) => {
    if (!matRef.current) return;
    const base = purified ? 0.42 : 0.25;
    const amp = purified ? 0.14 : 0.1;
    matRef.current.opacity =
      base + Math.sin(state.clock.elapsedTime * 1.2 + phase) * amp;
  });
  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[purified ? 0.22 : 0.16, 14]} />
      <meshBasicMaterial
        ref={matRef}
        color={purified ? '#f4b090' : '#a87850'}
        transparent
        opacity={purified ? 0.45 : 0.3}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
};
export const PathWaymarkers = ({ purified = false }) => {
  // Center [0,0,0] → Telaga [-7,0,-1] di barat
  const toTelaga = [];
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    toTelaga.push({
      pos: [-7 * t, 0.015, -1 * t],
      phase: i * 0.7,
    });
  }
  // Center [0,0,0] → Arsip [+7,0,-1] di timur (mirror Telaga)
  const toArsip = [];
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    toArsip.push({
      pos: [7 * t, 0.015, -1 * t],
      phase: 0.3 + i * 0.6,
    });
  }
  return (
    <>
      {/* Lempeng batu penanda versi Blender, hanya setelah kota pulih. */}
      {purified && <BakedPiece name="Penanda" />}
      {toTelaga.map((m, i) => (
        <PathWaymarker
          key={`wm-telaga-${i}`}
          pos={m.pos}
          phase={m.phase}
          purified={purified}
        />
      ))}
      {toArsip.map((m, i) => (
        <PathWaymarker
          key={`wm-arsip-${i}`}
          pos={m.pos}
          phase={m.phase}
          purified={purified}
        />
      ))}
    </>
  );
};

export const PetaFootprintTrails = () => (
  <>
    {/* Center [0,0,0] → Telaga [-7,0,-1] — perjalanan dari hub ke r3.
        Belum ada stone path connection (PETAK=[]) jadi trail ini juga
        berfungsi sbg visual hint route. */}
    <PetaFootprintTrail start={[-0.4, 0, -0.4]} end={[-6.4, 0, -1]} count={9} />
    {/* Center [0,0,0] → Arsip [+7,0,-1] — mirror Telaga di timur. */}
    <PetaFootprintTrail start={[0.4, 0, -0.4]} end={[6.4, 0, -1]} count={9} />
    {/* Side branch — wandering off ke arah luar gerbang
        (storytelling: ada yg keluar dari peta, gak balik). */}
    <PetaFootprintTrail start={[1, 0, 7]} end={[5, 0, 12]} count={7} />
  </>
);

// CobblestonePath — purified-only stone slab pavers along center→petak
// paths. Replaces footprint trail visual narrative ("ada yg ngerawat
// taman ini") tanpa nge-hide footprint (footprint tetep kerasa
// "personal trace" mixed dgn "infrastruktur"). Slab rounded rect
// (boxGeometry) dgn stone tone abu-cream + tilt random per stone.
// skipNearEnd: lempeng yang lebih dekat dari jarak ini ke ujung jalur
// dilewati, karena di sana jalan masuk landmark sendiri yang mengambil
// alih (batu pijak tobi-ishi Arsip, tepi Telaga). Dulu kedua sistem batu
// saling menumpuk.
const cobbleStoneDefs = (start, end, count, skipNearEnd = 0) => {
  const [sx, , sz] = start;
  const [ex, , ez] = end;
  const arr = [];
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    if (Math.hypot(ex - sx, ez - sz) * (1 - t) < skipNearEnd) continue;
    arr.push({
      pos: [sx + (ex - sx) * t, 0.025, sz + (ez - sz) * t],
      rot: ((i * 37) % 360) * (Math.PI / 180),
      scale: 0.9 + ((i * 13) % 5) * 0.07,
    });
  }
  return arr;
};
const COBBLE_GROUPS = [
  cobbleStoneDefs([-0.5, 0, -0.5], [-6.5, 0, -1], 6, 2.0),
  cobbleStoneDefs([0.5, 0, -0.5], [6.5, 0, -1], 6, 3.5),
  cobbleStoneDefs([0, 0, 0.5], [0, 0, 7.5], 7),
];
export const CobblestonePath = () => (
  <BakedPiece name="BatuJalan">
    {COBBLE_GROUPS.flat().map((s, i) => (
      <mesh
        key={`cobble-${i}`}
        position={[s.pos[0], 0.016, s.pos[2]]}
        rotation={[((i % 3) - 1) * 0.025, s.rot, ((i % 2) - 0.5) * 0.04]}
        scale={[s.scale, 1, s.scale]}
      >
        {/* Rebah di tanah. Dulu diputar -90° di sumbu x (sisa versi
            bidang datar), jadi tiap lempeng berdiri tegak setinggi
            ±0,3 seperti nisan di jalur ke Telaga, Arsip dan Gerbang. */}
        <townBoxGeometry args={[0.42, 0.05, 0.32]} />
        <meshStandardMaterial color="#a89880" roughness={0.95} />
      </mesh>
    ))}
  </BakedPiece>
);

// StoneLantern — Japanese toro-style stone garden lantern. Pillar
// stone (cylinder shaft) + cap (box) + warm emissive globe glowing
// inside roof slabs. Kerasa "ada yg ngerawat" + zen taman vibe.
// Slow glow pulse via useFrame. 4 stand di sepanjang waymarker paths.
// Lentera batu kasuga dari kit (kit/stoneLantern.js): umpak, tiang
// bercincin, rumah api bertiang enam, atap segi enam melengkung.
const StoneLantern = ({ pos, rot = 0 }) => {
  const lightMatRef = useRef();
  const geo = stoneLanternGeometries();
  useFrame((state) => {
    if (!lightMatRef.current) return;
    const t = state.clock.elapsedTime;
    lightMatRef.current.emissiveIntensity =
      0.55 + Math.sin(t * 0.9 + pos[0] * 1.7) * 0.18;
  });
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <BakedPiece name="Toro">
        <mesh geometry={geo.stone}>
          <meshStandardMaterial color="#a39279" roughness={0.95} />
        </mesh>
        <mesh geometry={geo.roof}>
          <meshStandardMaterial color="#7d6c55" roughness={0.95} />
        </mesh>
      </BakedPiece>
      {/* Cahaya di dalam rumah api, terlihat di antara tiang-tiangnya. */}
      <mesh geometry={geo.glow}>
        <meshStandardMaterial
          ref={lightMatRef}
          color="#f8c898"
          emissive="#f4a060"
          emissiveIntensity={0.6}
          roughness={0.6}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};
export const StoneLanterns = () => (
  <>
    {/* 4 lanterns along main waymarker path positions — tengah-jalan
        antara hub & petak. Slight tilt rotation per lantern supaya gak
        kerasa identical. */}
    <StoneLantern pos={[-3.5, 0, -0.6]} rot={0.18} />
    <StoneLantern pos={[3.5, 0, -0.6]} rot={-0.18} />
    <StoneLantern pos={[0.4, 0, 4]} rot={0.3} />
    <StoneLantern pos={[-0.4, 0, -3.8]} rot={-0.25} />
  </>
);

// StringLights — strands of small warm bulbs hanging between DeadTrees
// & DroughtRing radius. Single horizontal strand line dgn 6-8 bulb
// points emissive warm peach. Slight bob + bulb flicker random.
const StringLightStrand = ({ start, end, bulbCount = 7 }) => {
  const bulbMatRefs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    bulbMatRefs.current.forEach((mat, i) => {
      if (!mat) return;
      // Slight per-bulb flicker, deterministic phase
      mat.emissiveIntensity = 0.7 + Math.sin(t * 1.6 + i * 0.7) * 0.18;
    });
  });
  const bulbs = useMemo(() => {
    const arr = [];
    const [sx, sy, sz] = start;
    const [ex, ey, ez] = end;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 1) / (bulbCount + 1);
      // Sag curve — y dip in middle via sin t * pi
      const sag = Math.sin(t * Math.PI) * 0.15;
      arr.push({
        pos: [
          sx + (ex - sx) * t,
          sy + (ey - sy) * t - sag,
          sz + (ez - sz) * t,
        ],
      });
    }
    return arr;
  }, [start, end, bulbCount]);
  return (
    <>
      {bulbs.map((b, i) => (
        <mesh key={`bulb-${i}`} position={b.pos}>
          <sphereGeometry args={[0.04, 8, 6]} />
          <meshStandardMaterial
            ref={(el) => (bulbMatRefs.current[i] = el)}
            color="#fff0c8"
            emissive="#f8c898"
            emissiveIntensity={0.75}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
};
export const StringLights = () => (
  <>
    {/* Kabel + fitting versi Blender (peta-taman); bola lampu tetap kode. */}
    <BakedPiece name="KabelLampu" />
    {/* 3 strands antara berbagai outer-ring landmark positions */}
    <StringLightStrand start={[-9, 2.2, -6]} end={[-5, 2.1, -9]} bulbCount={6} />
    <StringLightStrand start={[6, 2.0, 6]} end={[10, 2.2, 3]} bulbCount={7} />
    <StringLightStrand start={[-2, 2.0, 9]} end={[4, 2.2, 9]} bulbCount={7} />
  </>
);
