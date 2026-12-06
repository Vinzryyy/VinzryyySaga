/**
 * Peta — Pohon Terakhir di tengah Peta (tajuk, buah, kelopak yang naik).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { kitCrown } from '../../kit/treeParts';
import LightShaft from '../../kit/LightShaft';
import TreeAura from '../TreeAura';
import PohonTerakhir, { CENTER_TREE_SCALE } from '../PohonTerakhir';
import { lerp } from '../mathUtil';
import { BakedPiece, BakedPropsProvider } from '../../kit/BakedProps';

// Pohon aprikot: trunk lebih ramping & tinggi, foliage 4 sphere
// dengan variasi warna hijau (sedikit shift hue per cluster supaya
// nggak flat), dan 6 fruit sphere oranye-aprikot sebagai tribut ke
// identitas Armeniaca (= aprikot dalam Latin). Fruit punya emissive
// tipis supaya kerasa "fresh", dan ke-pickup oleh Bloom di R0 nanti
// kalau tree dipake di Taman Akhir.
//
// Posisi fruit deterministik (di-memo) — bukan acak per render.
const FOLIAGE_CLUSTERS = [
  { pos: [0, 1.85, 0], radius: 0.85, color: '#7a9d5e' },
  { pos: [0.35, 2.15, 0.15], radius: 0.55, color: '#8eb070' },
  { pos: [-0.3, 2.05, -0.1], radius: 0.6, color: '#86a868' },
  { pos: [0.05, 2.4, -0.2], radius: 0.45, color: '#94b878' },
];
const FRUIT_POSITIONS = [
  { pos: [0.55, 1.95, 0.3], color: '#e89870' },
  { pos: [-0.45, 1.7, 0.25], color: '#e8a87c' },
  { pos: [0.1, 2.35, 0.5], color: '#ed9b6a' },
  { pos: [-0.55, 2.1, -0.3], color: '#e89870' },
  { pos: [0.4, 2.45, -0.4], color: '#e8a87c' },
  { pos: [0.0, 1.6, -0.55], color: '#ed9b6a' },
];

// CenterTree — pohon aprikot di pusat peta. Naratif baru: "Pohon
// Terakhir" — satu-satunya pohon yg masih hidup di sisa kota gurun
// yang runtuh (city ruins di horizon). Secara modul tetep link ke
// /26 (Pohon Kebaikan existing). Hover kasih emissive boost di semua
// CanopyUpwardPetal — magic counter-gravity petal yang naik dari
// area canopy Pohon ke langit, recycle. Visible cuma di legacy phase
// (postPurifiedProgress >= 0.85). Counter-intuitive arah (naik, bukan
// jatuh) bikin kerasa "kebaikan kembali ke langit" — Pohon ngelepas
// hadiah ke atas. 8 petal sparse, deterministic seeded position.
const CANOPY_UPWARD_PETAL_COUNT = 8;
// Kelopak berbentuk tetes membulat (dulu persegi panjang), 0,13 × 0,16.
const PETAL_GEO = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.08);
  sh.bezierCurveTo(0.075, -0.05, 0.072, 0.05, 0.02, 0.08);
  sh.quadraticCurveTo(0, 0.068, -0.02, 0.08);
  sh.bezierCurveTo(-0.072, 0.05, -0.075, -0.05, 0, -0.08);
  return new THREE.ShapeGeometry(sh, 6);
})();
const CanopyUpwardPetal = ({ idx }) => {
  const meshRef = useRef();
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const cycleLen = 8 + (idx % 3); // 8-10s per petal cycle
    const cycle = ((t + idx * 1.3) / cycleLen) % 1;
    // Y rises 2.4 → 5.0 over cycle, then respawns at bottom.
    const y = 2.4 + cycle * 2.6;
    // Base X/Z via deterministic seed per-idx — sebar di sekitar canopy
    const sx = ((idx * 1234567) % 1009) / 1009 - 0.5;
    const sz = ((idx * 7654321) % 1013) / 1013 - 0.5;
    const baseX = sx * 1.2;
    const baseZ = sz * 1.2;
    meshRef.current.position.x = baseX + 0.18 * Math.sin(t * 0.6 + idx * 0.7);
    meshRef.current.position.z = baseZ + 0.18 * Math.cos(t * 0.5 + idx * 0.5);
    meshRef.current.position.y = y;
    // Fade in/out — sine cycle peak di tengah, fade di ujung (bottom +
    // top) supaya pop-out terjadi di canopy area + di langit, gak
    // tiba-tiba muncul/menghilang.
    const fade = Math.sin(cycle * Math.PI);
    meshRef.current.material.opacity = fade * 0.7;
    // Tumble — slow rotation supaya petal flat plane gak boring
    meshRef.current.rotation.z = t * 0.4 + idx;
    meshRef.current.rotation.x = Math.sin(t * 0.3 + idx) * 0.5;
  });
  return (
    <mesh ref={meshRef} geometry={PETAL_GEO}>
      <meshBasicMaterial
        color="#f4b8a8"
        transparent
        opacity={0.6}
        side={THREE.DoubleSide}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
};

// foliage cluster, click → navigate.
export const CenterTree = ({
  hovered,
  visited = false,
  isMobile = false,
  purified = false,
  purifyProgress = 0,
  modalOpen = false,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const groupRef = useRef();
  const foliageMatRefs = useRef([]);
  const registerFoliageMat = useCallback((mat, i) => {
    foliageMatRefs.current[i] = mat;
  }, []);

  // Post-purified progression — purifyProgress udah 0.625 di 7000.
  // postPurifiedProgress remaps range 0.625→1.0 ke 0→1, dipakai utk
  // escalate visual drama dari 7000 (purified onset) ke 10000 (legacy
  // peak): emissive lebih bright, halo rings extra, fruit glow.
  const postPurifiedProgress = Math.max(0, Math.min(1, (purifyProgress - 0.625) / 0.375));
  // Gate untuk legacy-phase magic petals (canopy upward) — sekarang
  // satu-satunya legacy-only visual di CenterTree.
  const legacyMagicVisible = postPurifiedProgress >= 0.85;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    // Pohon aprikot pulau bergoyang lewat shader tajuknya; memutar
    // seluruh pohon akan melepas tanzaku dari dahannya.
    groupRef.current.rotation.y = purified ? 0 : Math.sin(t * 0.3) * 0.05;

    // Emissive baseline + hover boost. Purified baseline lerp dari
    // 0.12 (di 7000) ke 0.35 (di 10000) — pohon "makin bersinar" sampe
    // legacy phase. Hover state tetep top di 0.45.
    const purifiedBaseline = purified ? 0.12 + postPurifiedProgress * 0.23 : 0;
    const targetEm = hovered ? 0.45 : purifiedBaseline;
    const factor = Math.min(delta * 6, 1);
    foliageMatRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.emissiveIntensity = lerp(mat.emissiveIntensity, targetEm, factor);
    });
  });

  return (
    <group
      ref={groupRef}
      position={[0, 0, 0]}
      scale={CENTER_TREE_SCALE}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.();
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {/* Tap-target hitbox mobile — invisible larger box, thumb-friendly */}
      {isMobile && (
        <mesh position={[0, 1.2, 0]} visible={false}>
          <townCylinderGeometry args={[1.3, 1.3, 3, 8]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}
      {/* Visited halo — green glow ring di base, beda warna dari Gerbang
          (amber) + Lorong (warm yellow) supaya gampang dibedain. */}
      {visited && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.6, 0.7, 32]} />
          <meshStandardMaterial
            color="#a8d8b0"
            emissive="#7aa858"
            emissiveIntensity={0.5}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      )}
      {/* Pohon + umpak versi Blender (scripts/blender/pohon_terakhir.py)
          setelah kota pulih; sebelumnya dan selama memuat = versi kit. */}
      <BakedPropsProvider name="pohon-terakhir" relief={0.6} enabled={purified}>
      {/* Stone pedestal di bawah trunk — kasih grandeur, kerasa
          tree didedikasikan / monumental. */}
      <BakedPiece name="Umpak">
      <mesh position={[0, 0.04, 0]}>
        <townCylinderGeometry args={[0.45, 0.55, 0.08, 12]} />
        <meshStandardMaterial color="#5a5e6a" roughness={1} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <townCylinderGeometry args={[0.35, 0.45, 0.06, 12]} />
        <meshStandardMaterial color="#7a7e8a" roughness={0.9} />
      </mesh>
      </BakedPiece>
      {/* Mode pulau: pohon aprikot tua yang sedang mekar (kit). Versi
          lama (batang silinder + gumpalan hijau yang tumbuh mengikuti
          purifyProgress) tetap dipakai sebelum kota pulih. */}
      {purified ? (
        <PohonTerakhir
          trunkGlow={postPurifiedProgress * 0.15}
          matRef={registerFoliageMat}
        />
      ) : (
        <>
        {/* Trunk — ramping, tinggi 1.4, taper sedikit. Subtle warm
            emissive di post-purified phase: 0 di 7000, 0.15 di 10000.
            Pohon "bersinar dari dalam" kayak ada cahaya keluar dari
            kulit kayu — sinkron sama narasi "mercusuar Armeniaca". */}
        <mesh position={[0, 0.7, 0]}>
          <townCylinderGeometry args={[0.1, 0.15, 1.4, 10]} />
          <meshStandardMaterial
            color="#5a3e2b"
            emissive="#d4a574"
            emissiveIntensity={purified ? postPurifiedProgress * 0.15 : 0}
            roughness={0.95}
          />
        </mesh>
        {/* Foliage clusters — count progressive: foliage radius + cluster
            count scale dgn purifyProgress. Cluster 0 (biggest, main)
            always visible, additional clusters reveal at progress
            thresholds. Sapling→canopy continuous lerp. */}
        {FOLIAGE_CLUSTERS.map((c, i) => {
          // Cluster 0 always shown, 1-3 revealed gradually
          const revealAt = i === 0 ? 0 : 0.15 + (i - 1) * 0.25;
          if (purifyProgress < revealAt && !purified) return null;
          // Scale within cluster — grows from 60% to 100% across progress
          const localProgress = purified
            ? 1
            : Math.min(1, (purifyProgress - revealAt) / 0.3);
          const sizeScale = 0.6 + localProgress * 0.4;
          return (
            <BreathingFoliage
              key={`foliage-${i}`}
              position={c.pos}
              radius={c.radius * sizeScale}
              color={c.color}
              phase={i * 1.3}
              matRefCallback={(el) => {
                foliageMatRefs.current[i] = el;
              }}
            />
          );
        })}
        {/* Fruit aprikot — progressive reveal per count. Fruit 0 visible
            at progress 0.2, fruit 5 visible at 0.95. Ranum (high emissive
            intensity) saat mendekati purified. */}
        {FRUIT_POSITIONS.map((f, i) => {
          const fruitRevealAt = 0.2 + i * 0.13;
          if (purifyProgress < fruitRevealAt && !purified) return null;
          const fruitProgress = purified
            ? 1
            : Math.min(1, (purifyProgress - fruitRevealAt) / 0.2);
          const fruitSize = 0.06 + fruitProgress * 0.05;
          // Purified: emissive lerp dari 0.3 (di 7000) ke 0.55 (di 10000)
          // — buah "ranum keemasan" pas legacy phase.
          const fruitEmissive = purified
            ? 0.3 + postPurifiedProgress * 0.25
            : 0.15 + fruitProgress * 0.15;
          return (
            <mesh key={`fruit-${i}`} position={f.pos}>
              <sphereGeometry args={[fruitSize, 12, 10]} />
              <meshStandardMaterial
                color={f.color}
                emissive={f.color}
                emissiveIntensity={fruitEmissive}
                roughness={0.55}
                metalness={0.05}
              />
            </mesh>
          );
        })}
        </>
      )}
      {/* Purified bloom halo — concentric translucent rings di base
          pohon, peach-amber gradient. 3 ring base (revealed di 7000),
          2 ring extra (festivalPrep + legacy phase) bikin pohon makin
          "aura besar" mendekati 10000. Opacity per-ring lerp dengan
          postPurifiedProgress supaya 7000 brightness tipis, 10000 full. */}
      {purified && (
        <>
          {/* Revamp: aura = satu cakram pendar lembut dengan riak pelan
              (dulu 3–5 cincin pipih tanpa tonemap yang dari atas terbaca
              seperti papan sasaran). Makna lama tetap: melebar di
              festivalPrep (≥0,4) dan legacy (≥0,85), makin terang
              mendekati 10000. */}
          <TreeAura
            inner={0.62}
            outer={
              1.75 +
              (postPurifiedProgress >= 0.4 ? 0.45 : 0) +
              (postPurifiedProgress >= 0.85 ? 0.65 : 0)
            }
            opacity={0.16 + postPurifiedProgress * 0.1}
          />
          {/* Canopy upward petals — magic counter-gravity, naik dari
              area canopy ke langit, recycle. Legacy phase only.
              "Pohon ngelepas hadiah ke langit" — finale visual. */}
          {legacyMagicVisible &&
            Array.from({ length: CANOPY_UPWARD_PETAL_COUNT }).map((_, i) => (
              <CanopyUpwardPetal key={`uppetal-${i}`} idx={i} />
            ))}
          {/* Mercusuar beams (postPurifiedProgress >= 0.9 ≈ count 9700) —
              full-circle dgn dialog Arme `mercusuar`: "Pohon mulai
              memancarkan cahayanya... dulu mereka panggil Pohon ini
              'Mercusuar Armeniaca'." 4 light shafts dari atas canopy
              keluar ke langit, additive blending biar kerasa cahaya
              bukan solid geometry. Cone tipis tilted radial supaya
              cone tip di canopy top, base lebar di atas. */}
          {postPurifiedProgress >= 0.9 && (
            <group position={[0, 2.6, 0]}>
              {/* Revamp: berkas cahaya bergradasi (LightShaft) — terang di
                  pangkal kanopi, memudar ke langit dan ke tepi. Dulu
                  kerucut polos yang jadi gumpalan putih menyilaukan. */}
              {[0, 1, 2, 3].map((i) => {
                const angle = (i / 4) * Math.PI * 2;
                const tilt = 0.2; // radians outward
                const len = 3.1;
                return (
                  <LightShaft
                    key={`beam-${i}`}
                    from={[Math.sin(angle) * 0.05, 0.15, Math.cos(angle) * 0.05]}
                    to={[
                      Math.sin(angle) * Math.sin(tilt) * len,
                      0.15 + Math.cos(tilt) * len,
                      Math.cos(angle) * Math.sin(tilt) * len,
                    ]}
                    r0={0.05}
                    r1={0.42}
                    color="#ffc872"
                    opacity={Math.min(0.12, (postPurifiedProgress - 0.9) * 1.2)}
                  />
                );
              })}
              {/* Kolom tengah — kesan "lampu menara" mercusuar. */}
              <LightShaft
                from={[0, 0.05, 0]}
                to={[0, 3.4, 0]}
                r0={0.14}
                r1={0.34}
                color="#ffe2a8"
                opacity={Math.min(0.07, (postPurifiedProgress - 0.9) * 0.7)}
              />
            </group>
          )}
        </>
      )}
      </BakedPropsProvider>
      {/* Floating label saat hover — "Pohon Terakhir" + hint klik.
          Pohon aprikot tunggal yg masih hidup di sisa kota gurun, link
          ke modul Pohon Kebaikan (/26). */}
      {hovered && !modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, 2.9, 0]} center distanceFactor={10}>
          <div className="text-center pointer-events-none select-none whitespace-nowrap">
            <div className="text-white text-[12px] font-medium tracking-wide">
              Pohon Terakhir
            </div>
            <div className="text-emerald-300/80 text-[10px] mt-0.5 uppercase tracking-[0.15em]">
              Klik untuk siram →
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

// Breathing foliage — center tree foliage clusters subtle scale pulse,
// kerasa "pohon bernapas" idle. matRefCallback prop di-forward ke
// material supaya parent (CenterTree) tetap bisa boost emissive on
// hover.
const BreathingFoliage = ({ position, radius, color, phase = 0, matRefCallback }) => {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const scale = 1 + Math.sin(t * 0.7 + phase) * 0.03;
    ref.current.scale.set(scale, scale, scale);
  });
  return (
    <mesh
      ref={ref}
      position={position}
      geometry={kitCrown({ radius, seed: 200 + (Math.round(radius * 100) % 7), lobes: 6 })}
    >
      <meshStandardMaterial
        ref={matRefCallback}
        color={color}
        emissive={color}
        emissiveIntensity={0}
        roughness={0.75}
      />
    </mesh>
  );
};
