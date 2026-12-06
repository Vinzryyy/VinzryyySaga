/**
 * Peta — Era kering: kembaran rusak taman Jepang dan kolam (torii roboh, jizo terguling, tsukubai kering, omikuji sobek, dst.).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

// ──────────────────────────────────────────────────────────────────────
// Drought mirror set — elemen yang isi kekosongan koi-pond corner saat
// !purified. Mirror narasi: cekungan kering yang "dulunya kolam" →
// LotusPads/KoiShadows nanti, stone lantern roboh → StoneLanterns berdiri
// lagi, paper lantern sobek di tanah → FloatingPaperLanterns mengapung.
// Goal: user yang revisit setelah purify ngerasa "oh, ini dulu mati."
// ──────────────────────────────────────────────────────────────────────

// DriedPondBasin — cekungan tanah retak di posisi koi pond. Dua disc
// (outer rim + inner deeper) + 6 crack lines radial. Geometry flat —
// gak ngangkat permukaan, cuma overlay color/decal.
const DRIED_BASIN_CRACKS = (() => {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const angle = (Math.PI * 2 * i) / 7 + ((i * 0.6) % 0.5);
    const len = 0.55 + ((i * 13) % 5) * 0.12;
    out.push({ angle, len });
  }
  return out;
})();
export const DriedPondBasin = ({ pos = [-6.5, 0, -0.7] }) => (
  <group position={pos}>
    {/* Outer rim — area pond luar, warna lumpur kering */}
    <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[1.55, 14]} />
      <meshStandardMaterial color="#3e2e22" roughness={0.95} />
    </mesh>
    {/* Inner basin — lebih dalam, tanah lebih gelap */}
    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[1.1, 12]} />
      <meshStandardMaterial color="#2a1d14" roughness={0.95} />
    </mesh>
    {/* Crack lines — radial dari pusat, thin planes */}
    {DRIED_BASIN_CRACKS.map((c, i) => (
      <mesh
        key={`crk-${i}`}
        position={[
          Math.cos(c.angle) * c.len * 0.5,
          0.011,
          Math.sin(c.angle) * c.len * 0.5,
        ]}
        rotation={[-Math.PI / 2, 0, -c.angle]}
      >
        <planeGeometry args={[c.len, 0.022]} />
        <meshStandardMaterial color="#150c08" roughness={1} />
      </mesh>
    ))}
    {/* Tanah pecah di tengah — patch hexagonal kasar */}
    <mesh position={[0.15, 0.012, -0.1]} rotation={[-Math.PI / 2, 0, 0.3]}>
      <circleGeometry args={[0.18, 6]} />
      <meshStandardMaterial color="#1a100a" roughness={1} />
    </mesh>
    <mesh position={[-0.25, 0.012, 0.18]} rotation={[-Math.PI / 2, 0, -0.4]}>
      <circleGeometry args={[0.14, 6]} />
      <meshStandardMaterial color="#1a100a" roughness={1} />
    </mesh>
  </group>
);

// DriedLotusHusks — daun lotus mati di dasar basin. Mirror LotusPads
// purified posisinya & jumlahnya (7 husk vs 7 pad). Warna khaki coklat,
// tilt acak, beberapa dengan curl rim (cone ke samping).
const DRIED_HUSK_DEFS = [
  { pos: [-5.95, 0.012, -0.95], scale: 0.22, tilt: 0.5, curl: true },
  { pos: [-5.7, 0.012, -0.45], scale: 0.18, tilt: -0.4, curl: false },
  { pos: [-6.25, 0.012, -0.35], scale: 0.17, tilt: 0.6, curl: true },
  { pos: [-6.0, 0.012, 0.05], scale: 0.2, tilt: -0.5, curl: false },
  { pos: [-6.5, 0.012, -1.5], scale: 0.21, tilt: 0.3, curl: true },
  { pos: [-5.8, 0.012, -1.4], scale: 0.16, tilt: -0.6, curl: false },
  { pos: [-7.25, 0.012, -0.6], scale: 0.19, tilt: 0.45, curl: true },
];
export const DriedLotusHusks = () => (
  <>
    {DRIED_HUSK_DEFS.map((d, i) => (
      <group key={`husk-${i}`} position={d.pos} rotation={[0, d.tilt, 0]}>
        <mesh rotation={[-Math.PI / 2 + d.tilt * 0.15, 0, d.tilt * 0.5]}>
          <circleGeometry args={[d.scale, 8]} />
          <meshStandardMaterial color="#5a4630" roughness={0.95} side={2} />
        </mesh>
        {d.curl && (
          <mesh
            position={[d.scale * 0.6, 0.012, 0]}
            rotation={[0, 0, d.tilt * 0.8]}
          >
            <coneGeometry args={[d.scale * 0.32, 0.05, 5]} />
            <meshStandardMaterial color="#4a3624" roughness={0.95} />
          </mesh>
        )}
      </group>
    ))}
  </>
);

// FallenStoneLantern — stone lantern roboh. Fondasi tetap berdiri,
// tapi pilar/body/atap rebah ke samping. Single instance — mirror
// salah satu StoneLanterns ([-3.5, 0, -0.6] purified). Warna sedikit
// lebih gelap (faded + dust-coated).
export const FallenStoneLantern = ({ pos = [-3.7, 0, -0.4], rot = 0.6 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Foundation — masih berdiri */}
    <mesh position={[0, 0.04, 0]}>
      <townCylinderGeometry args={[0.16, 0.18, 0.08, 8]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Pilar — rebah ke samping */}
    <mesh position={[0.32, 0.1, 0.04]} rotation={[0, 0, Math.PI / 2 + 0.08]}>
      <townCylinderGeometry args={[0.08, 0.1, 0.6, 8]} />
      <meshStandardMaterial color="#6a5848" roughness={0.95} />
    </mesh>
    {/* Mid plate — terlepas di tanah */}
    <mesh position={[0.55, 0.02, -0.05]} rotation={[0.5, 0, 0.3]}>
      <townCylinderGeometry args={[0.14, 0.14, 0.04, 8]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Body lantern — miring + lebih jauh */}
    <mesh position={[0.78, 0.11, 0.08]} rotation={[0.15, 0.3, 0.4]}>
      <townBoxGeometry args={[0.2, 0.18, 0.2]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Atap — pecah, half-buried */}
    <mesh position={[1.0, 0.04, 0.2]} rotation={[0.7, 0.4, 0.3]}>
      <townBoxGeometry args={[0.28, 0.05, 0.28]} />
      <meshStandardMaterial color="#4a3828" roughness={0.95} />
    </mesh>
    {/* Cone tip — terpisah lagi */}
    <mesh position={[1.18, 0.05, 0.35]} rotation={[0.8, 0.5, 0.2]}>
      <coneGeometry args={[0.13, 0.12, 4]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    {/* Finial — bola kecil lepas */}
    <mesh position={[1.32, 0.03, 0.48]}>
      <sphereGeometry args={[0.025, 6, 4]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
  </group>
);

// TornFallenLantern — paper lantern jatuh, sobek, pudar. 3 instances
// di rim pond + path. Mirror FloatingPaperLanterns (4 lentera mengapung
// di air purified) — di drought mereka udah jatuh & sobek.
const TORN_LANTERN_DEFS = [
  { pos: [-5.2, 0, 0.5], rot: -0.5 },
  { pos: [-3.9, 0, 1.5], rot: 0.8 },
  { pos: [-6.8, 0, 1.0], rot: -1.1 },
];
const TornFallenLantern = ({ pos, rot }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Wooden frame — rusak, tilted */}
    <mesh position={[0, 0.025, 0]} rotation={[0.4, 0, 0.2]}>
      <townBoxGeometry args={[0.18, 0.04, 0.18]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    {/* Paper body — kolaps, miring, opacity rendah (sobek translucent) */}
    <mesh position={[0.06, 0.07, 0.04]} rotation={[0.3, 0.4, 0.25]}>
      <townBoxGeometry args={[0.14, 0.11, 0.14]} />
      <meshStandardMaterial
        color="#7a6858"
        roughness={0.95}
        transparent
        opacity={0.55}
      />
    </mesh>
    {/* Robekan kertas — fragment lying flat di tanah */}
    <mesh position={[0.22, 0.005, 0.14]} rotation={[-Math.PI / 2, 0, 0.6]}>
      <planeGeometry args={[0.12, 0.06]} />
      <meshStandardMaterial
        color="#6a5848"
        roughness={0.95}
        side={2}
        transparent
        opacity={0.5}
      />
    </mesh>
    <mesh position={[-0.15, 0.005, 0.18]} rotation={[-Math.PI / 2, 0, -0.3]}>
      <planeGeometry args={[0.08, 0.05]} />
      <meshStandardMaterial
        color="#7a6858"
        roughness={0.95}
        side={2}
        transparent
        opacity={0.45}
      />
    </mesh>
  </group>
);
export const TornFallenLanterns = () => (
  <>
    {TORN_LANTERN_DEFS.map((d, i) => (
      <TornFallenLantern key={`tfl-${i}`} pos={d.pos} rot={d.rot} />
    ))}
  </>
);

// CollapsedTorii — gerbang torii roboh, mirror WoodenTorii purified
// ([-4.2, 0, 1.2]). Dua pilar masih ngacung (lebih pendek, condong),
// crossbar atas rebah ke tanah miring. Cat merah pudar, kayu retak.
export const CollapsedTorii = ({ pos = [-4.2, 0, 1.2], rot = -0.35 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Pilar kiri — masih berdiri tapi condong, lebih pendek (patah) */}
    <mesh position={[-0.35, 0.3, 0]} rotation={[0, 0, -0.18]}>
      <townCylinderGeometry args={[0.06, 0.07, 0.6, 6]} />
      <meshStandardMaterial color="#6a2818" roughness={0.95} />
    </mesh>
    {/* Pilar kanan — patah lebih pendek lagi */}
    <mesh position={[0.32, 0.2, 0]} rotation={[0, 0, 0.22]}>
      <townCylinderGeometry args={[0.06, 0.07, 0.4, 6]} />
      <meshStandardMaterial color="#5a2418" roughness={0.95} />
    </mesh>
    {/* Crossbar atas (kasagi) — rebah ke tanah miring */}
    <mesh position={[0.0, 0.06, 0.35]} rotation={[Math.PI / 2 - 0.2, 0, 0.4]}>
      <townBoxGeometry args={[1.0, 0.07, 0.08]} />
      <meshStandardMaterial color="#6a2818" roughness={0.95} />
    </mesh>
    {/* Lintel bawah (nuki) — pecah jadi 2 fragment di tanah */}
    <mesh position={[-0.5, 0.04, 0.25]} rotation={[0.1, 0.3, 0.2]}>
      <townBoxGeometry args={[0.4, 0.05, 0.06]} />
      <meshStandardMaterial color="#5a2418" roughness={0.95} />
    </mesh>
    <mesh position={[0.45, 0.04, -0.2]} rotation={[0.08, -0.4, 0.15]}>
      <townBoxGeometry args={[0.35, 0.05, 0.06]} />
      <meshStandardMaterial color="#4a1f14" roughness={0.95} />
    </mesh>
    {/* Cat merah pudar fragment — strip kecil di tanah (warna fade) */}
    <mesh position={[-0.15, 0.005, 0.5]} rotation={[-Math.PI / 2, 0, 0.3]}>
      <planeGeometry args={[0.18, 0.04]} />
      <meshStandardMaterial
        color="#7a3020"
        roughness={0.95}
        side={2}
        transparent
        opacity={0.55}
      />
    </mesh>
  </group>
);

// ToppledJizo — patung jizo roboh, mirror JizoStatue purified
// ([-5.55, 0, 0.4]). Foundation stone masih ada, body figure tergeletak
// di sampingnya. Kepala lepas, bib merah pudar di tanah.
export const ToppledJizo = ({ pos = [-5.55, 0, 0.4], rot = 0.3 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Foundation stone — tetap berdiri (mirror purified) */}
    <mesh position={[0, 0.04, 0]}>
      <townCylinderGeometry args={[0.12, 0.14, 0.08, 8]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Body jizo — tergeletak miring di samping foundation */}
    <mesh position={[0.28, 0.08, 0.04]} rotation={[0, 0, Math.PI / 2 + 0.1]}>
      <townCylinderGeometry args={[0.08, 0.1, 0.32, 8]} />
      <meshStandardMaterial color="#6a5848" roughness={0.95} />
    </mesh>
    {/* Kepala lepas — sphere lebih jauh */}
    <mesh position={[0.5, 0.08, 0.1]}>
      <sphereGeometry args={[0.08, 8, 6]} />
      <meshStandardMaterial color="#6a5848" roughness={0.95} />
    </mesh>
    {/* Bib merah pudar — strip kain di tanah */}
    <mesh position={[0.2, 0.005, -0.15]} rotation={[-Math.PI / 2, 0, 0.4]}>
      <planeGeometry args={[0.22, 0.12]} />
      <meshStandardMaterial
        color="#8a3a28"
        roughness={0.95}
        side={2}
        transparent
        opacity={0.5}
      />
    </mesh>
    {/* Sliver fragment patung patah */}
    <mesh position={[0.35, 0.03, -0.05]} rotation={[0.3, 0.4, 0.1]}>
      <townBoxGeometry args={[0.08, 0.06, 0.08]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
  </group>
);

// KnockedOverSignpost — papan penunjuk kayu roboh, mirror WoodenSignpost
// purified ([-3.4, 0, 1.0]). Tiang patah miring di tanah, papan teks
// terlepas lebih jauh dengan kayu retak.
export const KnockedOverSignpost = ({ pos = [-3.4, 0, 1.0], rot = -0.3 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Stump pole — fondasi kayu masih nempel di tanah */}
    <mesh position={[0, 0.08, 0]}>
      <townCylinderGeometry args={[0.035, 0.045, 0.16, 6]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    {/* Pole patah — rebah miring di tanah, splintered tip */}
    <mesh position={[0.32, 0.04, 0.04]} rotation={[0, 0, Math.PI / 2 + 0.15]}>
      <townCylinderGeometry args={[0.035, 0.04, 0.6, 6]} />
      <meshStandardMaterial color="#4a3018" roughness={0.95} />
    </mesh>
    {/* Papan signpost — terlepas, datar di tanah jauh */}
    <mesh position={[0.65, 0.025, 0.12]} rotation={[0.1, 0.3, 0.05]}>
      <townBoxGeometry args={[0.32, 0.04, 0.2]} />
      <meshStandardMaterial color="#4a3018" roughness={0.95} />
    </mesh>
    {/* Splinters — 2 keping kayu kecil */}
    <mesh position={[0.5, 0.02, -0.08]} rotation={[0.05, 0.5, 0.1]}>
      <townBoxGeometry args={[0.12, 0.02, 0.03]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    <mesh position={[0.85, 0.02, 0.22]} rotation={[0.1, -0.3, 0.08]}>
      <townBoxGeometry args={[0.08, 0.02, 0.025]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
  </group>
);

// WitheredCattails — cattails kering di rim pond, mirror CATTAIL_DEFS
// purified. Reuse positions yang sama biar pas restore, mereka tumbuh
// di slot identik. Stalks coklat khaki + heads gugur sebagian.
const WITHERED_CATTAIL_DEFS = [
  { pos: [-5.45, 0, -0.5], count: 2, seed: 1 },
  { pos: [-5.7, 0, 0.05], count: 3, seed: 2 },
  { pos: [-5.95, 0, 0.4], count: 2, seed: 3 },
  { pos: [-6.6, 0, 0.55], count: 3, seed: 4 },
  { pos: [-7.2, 0, 0.55], count: 2, seed: 5 },
  { pos: [-7.8, 0, 0.25], count: 2, seed: 6 },
];
export const WitheredCattails = () => (
  <>
    {WITHERED_CATTAIL_DEFS.map((c, ci) => (
      <group key={`wc-${ci}`} position={c.pos}>
        {Array.from({ length: c.count }).map((_, j) => {
          const k = j + c.seed * 7;
          const offX = ((k * 37) % 5) * 0.04 - 0.08;
          const offZ = ((k * 53) % 5) * 0.04 - 0.08;
          const height = 0.3 + ((k * 13) % 4) * 0.06;
          // Tilt lebih ekstrem dari purified — kering condong
          const tilt = 0.2 + ((k * 17) % 5) * 0.08;
          const hasHead = k % 3 !== 0;
          return (
            <group
              key={j}
              position={[offX, 0, offZ]}
              rotation={[tilt, 0, tilt * 0.9]}
            >
              {/* Stalk khaki kering */}
              <mesh position={[0, height / 2, 0]}>
                <townCylinderGeometry args={[0.01, 0.015, height, 5]} />
                <meshStandardMaterial color="#7a6a48" roughness={0.95} />
              </mesh>
              {/* Head — sebagian gugur, jadi cuma sebagian ada */}
              {hasHead && (
                <mesh position={[0, height + 0.04, 0]}>
                  <townCylinderGeometry args={[0.02, 0.02, 0.08, 5]} />
                  <meshStandardMaterial color="#5a3818" roughness={0.95} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    ))}
  </>
);

// DriedTsukubai — water basin retak tanpa air, mirror Tsukubai purified
// ([-4.5, 0, 1.4]). Bowl miring, water surface absent, bamboo spout
// patah jatuh di tanah. Mossy crusted dry look via color shift.
export const DriedTsukubai = ({ pos = [-4.5, 0, 1.4], rot = 0.3 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Foundation — masih ada, sedikit miring */}
    <mesh position={[0, 0.05, 0]} rotation={[0.08, 0, 0.05]}>
      <townCylinderGeometry args={[0.25, 0.3, 0.1, 10]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Bowl basin — retak, miring lebih jauh */}
    <mesh position={[0.04, 0.16, 0]} rotation={[0.18, 0, 0.12]}>
      <townCylinderGeometry args={[0.2, 0.22, 0.14, 12]} />
      <meshStandardMaterial color="#6a5848" roughness={0.95} />
    </mesh>
    {/* Crack di bibir basin — strip gelap */}
    <mesh position={[0.18, 0.22, 0]} rotation={[0.2, 0, 1.2]}>
      <townBoxGeometry args={[0.16, 0.02, 0.01]} />
      <meshStandardMaterial color="#1a100a" roughness={1} />
    </mesh>
    {/* Bamboo support post — patah pendek, condong */}
    <mesh position={[-0.35, 0.18, 0]} rotation={[0, 0, -0.2]}>
      <townCylinderGeometry args={[0.03, 0.03, 0.32, 6]} />
      <meshStandardMaterial color="#5a4830" roughness={0.95} />
    </mesh>
    {/* Bamboo spout (kakei) — terlepas di tanah */}
    <mesh position={[-0.15, 0.03, 0.1]} rotation={[0.5, 0.3, -0.5]}>
      <townCylinderGeometry args={[0.022, 0.022, 0.35, 6]} />
      <meshStandardMaterial color="#7a6038" roughness={0.95} />
    </mesh>
    {/* Sliver fragment kayu pecah */}
    <mesh position={[0.1, 0.02, 0.18]} rotation={[0.1, 0.6, 0.05]}>
      <townBoxGeometry args={[0.06, 0.015, 0.015]} />
      <meshStandardMaterial color="#5a4830" roughness={0.95} />
    </mesh>
  </group>
);

// BrokenBambooCluster — bamboo stalks roboh + snapped tips. Mirror
// BambooCluster purified ([-3.8, 0, 0.5]). 4 stalk pendek (patah
// halfway), beberapa rebah di tanah. Daun lepas (small leaf planes)
// scattered around.
const BROKEN_BAMBOO_DEFS = [
  { offset: [0, 0, 0], height: 0.7, tilt: 0.05, snapped: true },
  { offset: [0.18, 0, 0.08], height: 0.45, tilt: -0.15, snapped: true },
  { offset: [-0.12, 0, 0.15], height: 0.85, tilt: 0.08, snapped: false },
  { offset: [0.06, 0, -0.14], height: 0.55, tilt: -0.1, snapped: true },
];
const BROKEN_BAMBOO_LEAVES = [
  { pos: [0.3, 0.01, 0.25], rot: 0.4 },
  { pos: [-0.25, 0.01, -0.1], rot: -0.8 },
  { pos: [0.15, 0.01, 0.4], rot: 1.0 },
  { pos: [-0.35, 0.01, 0.3], rot: -0.3 },
  { pos: [0.4, 0.01, -0.2], rot: 0.7 },
];
export const BrokenBambooCluster = ({ pos = [-3.8, 0, 0.5] }) => (
  <group position={pos}>
    {BROKEN_BAMBOO_DEFS.map((s, i) => (
      <group
        key={`bbroken-${i}`}
        position={s.offset}
        rotation={[s.tilt, 0, s.tilt * 0.7]}
      >
        {/* Stalk patah pendek (lebih khaki / pudar dari purified) */}
        <mesh position={[0, s.height / 2, 0]}>
          <townCylinderGeometry args={[0.04, 0.05, s.height, 6]} />
          <meshStandardMaterial color="#6a7848" roughness={0.95} />
        </mesh>
        {/* Joint rings sepanjang stalk */}
        {[0.25, 0.5, 0.75].map(
          (y, j) =>
            y < s.height && (
              <mesh key={j} position={[0, y, 0]}>
                <townCylinderGeometry args={[0.045, 0.045, 0.015, 6]} />
                <meshStandardMaterial color="#5a6838" roughness={0.95} />
              </mesh>
            )
        )}
        {/* Snapped tip — splinter chunk kayu di ujung */}
        {s.snapped && (
          <mesh position={[0.02, s.height + 0.04, 0]} rotation={[0, 0, 0.4]}>
            <coneGeometry args={[0.035, 0.08, 4]} />
            <meshStandardMaterial color="#5a6838" roughness={0.95} />
          </mesh>
        )}
      </group>
    ))}
    {/* Stalk yang rebah penuh di tanah */}
    <mesh position={[0.35, 0.04, -0.25]} rotation={[0, 0.4, Math.PI / 2 + 0.1]}>
      <townCylinderGeometry args={[0.04, 0.05, 0.95, 6]} />
      <meshStandardMaterial color="#5a6838" roughness={0.95} />
    </mesh>
    <mesh position={[-0.4, 0.04, 0.35]} rotation={[0, -0.3, Math.PI / 2 - 0.15]}>
      <townCylinderGeometry args={[0.035, 0.045, 0.7, 6]} />
      <meshStandardMaterial color="#5a6838" roughness={0.95} />
    </mesh>
    {/* Fallen leaves — planes flat di tanah */}
    {BROKEN_BAMBOO_LEAVES.map((l, i) => (
      <mesh
        key={`bbleaf-${i}`}
        position={l.pos}
        rotation={[-Math.PI / 2, 0, l.rot]}
      >
        <planeGeometry args={[0.08, 0.025]} />
        <meshStandardMaterial
          color="#4a5828"
          roughness={0.95}
          side={2}
          transparent
          opacity={0.65}
        />
      </mesh>
    ))}
  </group>
);

// DisplacedSteppingStones — slate stones miring tenggelam / displaced
// dari grid lurus purified. (Rotasi x dulu -π/2 seperti bidang datar,
// padahal geometrinya kotak: lempeng berdiri tegak. Sekarang rebah,
// dengan miring kecil.) Mirror SteppingStones (4 stones lurus dari
// bridge ke picnic set). Drought: stones tilted, sebagian sunken
// half-buried (lower y), warna lebih cokelat-lumpur.
const DISPLACED_STEPPING_DEFS = [
  { pos: [-4.65, 0.02, 1.62], rot: 0.6, scale: 1.0, sunken: false },
  { pos: [-4.1, 0.005, 1.85], rot: -0.4, scale: 0.95, sunken: true },
  { pos: [-3.35, 0.04, 1.88], rot: 0.9, scale: 1.05, sunken: false },
  { pos: [-2.85, 0.01, 2.15], rot: -0.6, scale: 0.95, sunken: true },
];
export const DisplacedSteppingStones = () => (
  <>
    {DISPLACED_STEPPING_DEFS.map((s, i) => (
      <mesh
        key={`dstep-${i}`}
        position={s.pos}
        rotation={[s.sunken ? 0.12 : 0.04, s.rot, s.sunken ? -0.08 : 0.03]}
        scale={[s.scale * 0.55, 1, s.scale * 0.46]}
      >
        <townBoxGeometry args={[1, 0.07, 1]} />
        <meshStandardMaterial color="#6a5848" roughness={0.95} />
      </mesh>
    ))}
    {/* 1 stone pecah jadi 2 fragment */}
    <mesh
      position={[-3.7, 0.025, 2.4]}
      rotation={[0.1, 0.3, 0.06]}
      scale={[0.3, 1, 0.28]}
    >
      <townBoxGeometry args={[1, 0.07, 1]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    <mesh
      position={[-3.45, 0.02, 2.55]}
      rotation={[-0.08, -0.5, 0.12]}
      scale={[0.22, 1, 0.18]}
    >
      <townBoxGeometry args={[1, 0.07, 1]} />
      <meshStandardMaterial color="#4a3828" roughness={0.95} />
    </mesh>
  </>
);

// TornOmikujiStrips — paper fortune strips terlepas/sobek, posts patah.
// Mirror OmikujiStrips purified ([-4.0, 0, 2.5]). Drought: crossbar
// rebah, beberapa strip masih nyangkut pelan goyang, sisa scattered
// flat di tanah.
const TORN_OMIKUJI_FLOOR = [
  { pos: [-0.2, 0.005, 0.15], rot: 0.5, len: 0.2 },
  { pos: [0.1, 0.005, -0.18], rot: -0.7, len: 0.16 },
  { pos: [0.3, 0.005, 0.3], rot: 1.0, len: 0.18 },
  { pos: [-0.4, 0.005, -0.05], rot: -0.3, len: 0.22 },
];
// CrackedRimStones — drought twin MossyRimStones. Slot identik (7 batu
// ring di rim Telaga), tapi tanpa moss cap, sedikit lebih datar (sunken),
// dengan crack thin di atas. Color shift ke earth-brown faded.
const CRACKED_RIM_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + 0.4;
    const r = 1.72 + ((i * 11) % 4) * 0.04;
    arr.push({
      pos: [-7 + Math.cos(angle) * r, 0.03, -1 + Math.sin(angle) * r],
      scale: [
        0.28 + ((i * 13) % 5) * 0.05,
        0.13 + ((i * 17) % 5) * 0.03,
        0.32 + ((i * 19) % 5) * 0.06,
      ],
      rot: ((i * 29) % 360) * (Math.PI / 180),
      cracked: i % 2 === 0,
    });
  }
  return arr;
})();
export const CrackedRimStones = () => (
  <>
    {CRACKED_RIM_DEFS.map((s, i) => (
      <group
        key={`crackrim-${i}`}
        position={s.pos}
        rotation={[0, s.rot, 0]}
        scale={s.scale}
      >
        <mesh>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#6a5a48" roughness={0.98} />
        </mesh>
        {/* Crack line di puncak — strip gelap thin */}
        {s.cracked && (
          <mesh position={[0, 0.95, 0]} rotation={[-Math.PI / 2, 0, 0.3]}>
            <planeGeometry args={[0.7, 0.06]} />
            <meshStandardMaterial color="#1a100a" roughness={1} />
          </mesh>
        )}
      </group>
    ))}
  </>
);

export const TornOmikujiStrips = ({ pos = [-4.0, 0, 2.5], rot = -0.2 }) => {
  const hangingRef = useRef();
  useFrame((state) => {
    if (!hangingRef.current) return;
    const t = state.clock.elapsedTime;
    hangingRef.current.rotation.z = Math.sin(t * 0.6) * 0.18;
  });
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {/* Left post — patah pendek, condong */}
      <mesh position={[-0.45, 0.3, 0]} rotation={[0, 0, -0.18]}>
        <townCylinderGeometry args={[0.025, 0.025, 0.6, 6]} />
        <meshStandardMaterial color="#5a4830" roughness={0.95} />
      </mesh>
      {/* Right post — patah lebih pendek lagi */}
      <mesh position={[0.45, 0.2, 0]} rotation={[0, 0, 0.22]}>
        <townCylinderGeometry args={[0.025, 0.025, 0.4, 6]} />
        <meshStandardMaterial color="#5a4830" roughness={0.95} />
      </mesh>
      {/* Crossbar — rebah di tanah miring */}
      <mesh
        position={[0, 0.04, 0.25]}
        rotation={[Math.PI / 2, 0, 0.18]}
      >
        <townCylinderGeometry args={[0.022, 0.022, 0.95, 6]} />
        <meshStandardMaterial color="#7a6038" roughness={0.95} />
      </mesh>
      {/* 1 strip masih nyangkut di left post, goyang pelan */}
      <group ref={hangingRef} position={[-0.45, 0.58, 0]}>
        <mesh position={[0, -0.1, 0]}>
          <planeGeometry args={[0.05, 0.2]} />
          <meshStandardMaterial
            color="#dac8a8"
            roughness={0.95}
            side={2}
            transparent
            opacity={0.8}
          />
        </mesh>
      </group>
      {/* Strip kertas scattered di tanah */}
      {TORN_OMIKUJI_FLOOR.map((s, i) => (
        <mesh
          key={`tomi-${i}`}
          position={s.pos}
          rotation={[-Math.PI / 2, 0, s.rot]}
        >
          <planeGeometry args={[0.05, s.len]} />
          <meshStandardMaterial
            color="#c8b698"
            roughness={0.95}
            side={2}
            transparent
            opacity={0.7}
          />
        </mesh>
      ))}
      {/* Knot merah pudar — sliver kecil di tanah */}
      <mesh position={[-0.05, 0.008, 0.05]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <planeGeometry args={[0.025, 0.025]} />
        <meshStandardMaterial
          color="#8a4030"
          roughness={0.95}
          side={2}
          transparent
          opacity={0.55}
        />
      </mesh>
    </group>
  );
};
