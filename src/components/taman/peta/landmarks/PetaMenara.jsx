/**
 * Peta — Landmark Menara Jam.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import MenaraJamModel, { MenaraJamBoundary } from '../MenaraJamModel';
import { lerp } from '../mathUtil';

// PetaMenara — petak r4 di utara peta (z=-8, lebih jauh dari hub
// dibanding Telaga/Arsip @ z=-1 supaya silhouette tower tinggi kebaca
// dari atas). Vertikal landmark — bukan flat disc/bangunan kayak r2/r3,
// tapi menara ramping yang nembus skyline. 3 state berdasarkan tree
// support count:
//   locked   (count < 3000)  — menara ambruk: base utuh, kolom miring
//                              tergeletak ke -X, dial pecah di tanah,
//                              opacity muted + lock cube di base.
//   drought  (3000-4999)     — menara berdiri lagi, dial cracked, satu
//                              jarum (menit) hilang, ada hint emissive
//                              dim di dial. Stub fase awal — full detail
//                              menyusul saat scene-nya dibangun.
//   restored (>=5000)        — dial bersih, 2 jarum, kaca patri glow
//                              warm di belakang dial, lonceng kecil di
//                              puncak. Stub fase awal.
//
// Position [0, 0, -8] (utara, lebih jauh dari hub). Tinggi total ~3.2
// units (vs petak lain yang ~0.8) — vertikal contrast biar kerasa
// landmark.
export const PetaMenara = ({
  hovered,
  visited = false,
  isMobile = false,
  petakState = 'locked',
  modalOpen = false,
  armeniacaCount = 0,
  // 1 siang .. 0 malam (TamanScene), untuk jendela dan muka jam model pulih.
  golden = 1,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const groupRef = useRef();
  const dialMatRef = useRef();
  const bellMatRef = useRef();
  // Refs polish 2026-05-13: stainedGlass = backplate kaca patri di
  // belakang dial restored (match TamanMenaraJam scene). pendulum =
  // bandul rotation swing reactive ke state.
  const stainedGlassRef = useRef();
  const pendulumRef = useRef();

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Hover lift dinaikin (0.25→0.4) sejak menara petak di-scale 1.7×
      // — kalau tetap 0.25 lift visualnya keciilan proporsional.
      const targetY = hovered && petakState !== 'locked' ? 0.4 : 0;
      const factor = Math.min(delta * 8, 1);
      groupRef.current.position.y = lerp(
        groupRef.current.position.y,
        targetY,
        factor,
      );
    }
    if (dialMatRef.current && petakState === 'restored') {
      const t = state.clock.elapsedTime;
      // Hover boost — restored dial emissive naik subtle saat user
      // hover, kerasa "responding to attention".
      const hoverBonus = hovered ? 0.25 : 0;
      dialMatRef.current.emissiveIntensity =
        0.5 + Math.sin(t * 0.6) * 0.12 + hoverBonus;
    }
    if (stainedGlassRef.current && petakState === 'restored') {
      const t = state.clock.elapsedTime;
      stainedGlassRef.current.emissiveIntensity =
        0.55 + Math.sin(t * 0.55) * 0.15;
    }
    if (bellMatRef.current && petakState === 'restored') {
      const t = state.clock.elapsedTime;
      bellMatRef.current.emissiveIntensity =
        0.35 + Math.sin(t * 1.4) * 0.1;
    }
    if (pendulumRef.current && petakState !== 'locked') {
      const t = state.clock.elapsedTime;
      // Drought subtle swing (0.06 rad), restored full (0.14 rad). Gak
      // pakai schedule data check di sini — wasteful buat 7 petak di map
      // view. Heuristic state-based aja.
      const amp = petakState === 'restored' ? 0.14 : 0.06;
      pendulumRef.current.rotation.z = Math.sin(t * (Math.PI / 1.2)) * amp;
    }
  });

  const isLocked = petakState === 'locked';
  const isRestored = petakState === 'restored';
  const baseOpacity = isLocked ? 0.55 : 1;

  // Color palette per state — locked grey-muted, drought stone-warm,
  // restored bronze + warm emissive. Japanese pivot: ishigaki stone +
  // shikkui plaster palette consistent dgn destination scene r4.
  const stoneColor = isRestored ? '#a89478' : isLocked ? '#5a5048' : '#7a6858';

  const sublabel = isLocked
    ? 'Belum terbuka'
    : isRestored
    ? 'Yagura pulih'
    : 'Yagura berlumut';

  const basePlatform = (
    <mesh position={[0, 0.08, 0]}>
      <townCylinderGeometry args={[0.85, 0.95, 0.16, 12]} />
      <meshStandardMaterial
        color="#5a4838"
        roughness={0.95}
        transparent
        opacity={baseOpacity}
      />
    </mesh>
  );

  // Menara versi lama (kotak-kotak): dipakai keadaan gersang, dan untuk
  // keadaan pulih hanya selama model Blender dimuat atau kalau gagal.
  const legacyTower = (
    <>
      {/* === DROUGHT/RESTORED STATE: twin yagura mini ===
          Japanese pivot — match destination scene `/armeniacaTown/r4`:
          twin yagura (X ±0.55) + mini honden di antara. Shoji dial
          di +Z face yagura kiri (pulse via dialMatRef + stainedGlassRef).
          Bonshō di yagura kiri (bellMatRef pulse). Sōrin spire utuh
          di restored, broken stub tilted di drought. */}
      {/* Engawa base ring band di tanah */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.85, 24]} />
        <meshStandardMaterial color="#3a2818" roughness={0.95} />
      </mesh>
      {/* === TWIN YAGURA === 2× mini yagura at X ±0.55. Tower kiri
          (isFront=true) dapet refs supaya dialMatRef/stainedGlassRef/
          bellMatRef pulse animations kebagian. Sōrin spire utuh
          kalau restored, broken stub tilted kalau drought. */}
      {[
        { x: -0.55, isFront: true },
        { x: 0.55, isFront: false },
      ].map(({ x, isFront }) => (
        <group key={`yagura-mini-${x}`} position={[x, 0, 0]}>
          {/* Ishigaki base */}
          <mesh position={[0, 0.18, 0]}>
            <townBoxGeometry args={[0.42, 0.36, 0.42]} />
            <meshStandardMaterial color={stoneColor} roughness={0.95} />
          </mesh>
          {/* Plaster shaft (shikkui) */}
          <mesh position={[0, 1.16, 0]}>
            <townBoxGeometry args={[0.32, 1.55, 0.32]} />
            <meshStandardMaterial
              color={isRestored ? '#c8b898' : '#7a6858'}
              roughness={0.9}
            />
          </mesh>
          {/* 4 corner wood beams */}
          {[
            [0.16, 0.16],
            [-0.16, 0.16],
            [0.16, -0.16],
            [-0.16, -0.16],
          ].map(([cx, cz], i) => (
            <mesh key={`beam-${i}`} position={[cx, 1.16, cz]}>
              <townBoxGeometry args={[0.018, 1.55, 0.018]} />
              <meshStandardMaterial
                color={isRestored ? '#5a3a18' : '#3a2818'}
                roughness={0.85}
              />
            </mesh>
          ))}
          {/* Mid eaves irimoya (small overhang) */}
          <mesh position={[0, 1.98, 0]}>
            <townBoxGeometry args={[0.5, 0.1, 0.5]} />
            <meshStandardMaterial
              color={isRestored ? '#3a3838' : '#2a2828'}
              roughness={0.85}
            />
          </mesh>
          {/* Clock chamber */}
          <mesh position={[0, 2.45, 0]}>
            <townBoxGeometry args={[0.4, 0.7, 0.4]} />
            <meshStandardMaterial
              color={isRestored ? '#c8b898' : '#7a6858'}
              roughness={0.9}
            />
          </mesh>
          {/* Shoji outer glow halo (+Z face, behind dial) — wire
              stainedGlassRef ke yagura kiri (isFront) */}
          <mesh position={[0, 2.5, 0.205]} rotation={[Math.PI / 2, 0, 0]}>
            <townCylinderGeometry args={[0.155, 0.155, 0.02, 18]} />
            <meshStandardMaterial
              ref={isFront ? stainedGlassRef : null}
              color={isRestored ? '#f4d8a8' : '#3a2818'}
              emissive={isRestored ? '#e8b878' : '#000000'}
              emissiveIntensity={isRestored ? 0.55 : 0}
              roughness={0.6}
              transparent
              opacity={isRestored ? 0.85 : 0.7}
              toneMapped={false}
            />
          </mesh>
          {/* Shoji dial face (smaller, inner) — dialMatRef yagura kiri */}
          <mesh position={[0, 2.5, 0.222]} rotation={[Math.PI / 2, 0, 0]}>
            <townCylinderGeometry args={[0.13, 0.13, 0.015, 16]} />
            <meshStandardMaterial
              ref={isFront ? dialMatRef : null}
              color={isRestored ? '#f8e0b0' : '#3a3530'}
              emissive={isRestored ? '#e8a868' : '#000000'}
              emissiveIntensity={isRestored ? 0.5 : 0}
              roughness={isRestored ? 0.5 : 1}
              transparent={!isRestored}
              opacity={isRestored ? 1 : 0.85}
            />
          </mesh>
          {/* Wooden rim torus */}
          <mesh position={[0, 2.5, 0.232]}>
            <torusGeometry args={[0.13, 0.012, 6, 16]} />
            <meshStandardMaterial
              color={isRestored ? '#6a4828' : '#3a2818'}
              roughness={0.85}
            />
          </mesh>
          {/* 4 cardinal kōshi spokes */}
          {[0, 1, 2, 3].map((i) => {
            const angle = (i / 4) * Math.PI * 2;
            return (
              <mesh
                key={`spoke-${i}`}
                position={[Math.sin(angle) * 0.065, 2.5 + Math.cos(angle) * 0.065, 0.238]}
                rotation={[0, 0, -angle]}
              >
                <townBoxGeometry args={[0.012, 0.13, 0.005]} />
                <meshStandardMaterial
                  color={isRestored ? '#6a4828' : '#3a2818'}
                  roughness={0.85}
                />
              </mesh>
            );
          })}
          {/* Dial center pin */}
          <mesh position={[0, 2.5, 0.244]}>
            <sphereGeometry args={[0.018, 6, 4]} />
            <meshStandardMaterial color="#3a2818" roughness={0.7} />
          </mesh>
          {/* Dial crack — drought only */}
          {!isRestored && (
            <mesh position={[-0.03, 2.46, 0.245]} rotation={[0, 0, -0.7]}>
              <townBoxGeometry args={[0.005, 0.22, 0.003]} />
              <meshStandardMaterial color="#1a0f08" roughness={1} />
            </mesh>
          )}
          {/* Top irimoya roof */}
          <mesh position={[0, 2.9, 0]}>
            <townBoxGeometry args={[0.58, 0.16, 0.58]} />
            <meshStandardMaterial
              color={isRestored ? '#3a3838' : '#2a2828'}
              roughness={0.85}
            />
          </mesh>
          {/* Roof ridge cap (restored only) */}
          {isRestored && (
            <mesh position={[0, 3.01, 0]}>
              <townBoxGeometry args={[0.48, 0.06, 0.5]} />
              <meshStandardMaterial color="#3a3838" roughness={0.85} />
            </mesh>
          )}
          {/* === SŌRIN === restored: full spire + jewel.
              Drought: tilted broken stub. */}
          {isRestored ? (
            <>
              {/* Sōrin shaft */}
              <mesh position={[0, 3.25, 0]}>
                <townCylinderGeometry args={[0.012, 0.012, 0.4, 6]} />
                <meshStandardMaterial
                  color="#c89860"
                  emissive="#e8a868"
                  emissiveIntensity={0.32}
                  roughness={0.5}
                  metalness={0.55}
                />
              </mesh>
              {/* Kurin rings (3 mini) */}
              {[3.15, 3.25, 3.35].map((y, i) => (
                <mesh key={`kurin-${i}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.035, 0.005, 4, 10]} />
                  <meshStandardMaterial color="#c89860" roughness={0.5} metalness={0.55} />
                </mesh>
              ))}
              {/* Hōju jewel */}
              <mesh position={[0, 3.52, 0]}>
                <sphereGeometry args={[0.045, 10, 8]} />
                <meshStandardMaterial
                  color="#c89860"
                  emissive="#e8a868"
                  emissiveIntensity={0.4}
                  roughness={0.45}
                  metalness={0.6}
                />
              </mesh>
            </>
          ) : (
            // Drought — broken tilted sōrin stub
            <group rotation={[0.25, 0, isFront ? 0.18 : -0.15]}>
              <mesh position={[0, 3.12, 0]}>
                <townCylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
                <meshStandardMaterial color="#3a2818" roughness={0.95} />
              </mesh>
              <mesh position={[0, 3.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.032, 0.005, 4, 10]} />
                <meshStandardMaterial color="#3a2818" roughness={0.95} />
              </mesh>
            </group>
          )}
          {/* Bonshō (bell) — restored only, di yagura kiri (isFront).
              bellMatRef pulse di useFrame. */}
          {isRestored && isFront && (
            <group position={[0, 2.75, -0.22]}>
              <mesh>
                <townCylinderGeometry args={[0.055, 0.07, 0.12, 10, 1, true]} />
                <meshStandardMaterial
                  ref={bellMatRef}
                  color="#a87838"
                  emissive="#c89048"
                  emissiveIntensity={0.32}
                  roughness={0.55}
                  metalness={0.55}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {/* Crown */}
              <mesh position={[0, 0.07, 0]}>
                <sphereGeometry args={[0.025, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#8a5828" roughness={0.6} metalness={0.55} />
              </mesh>
            </group>
          )}
          {/* Moss patch on ishigaki base — drought only */}
          {!isRestored && (
            <mesh position={[0.15, 0.365, 0.05]} rotation={[-Math.PI / 2, 0, 0.3]}>
              <circleGeometry args={[0.13, 8]} />
              <meshStandardMaterial
                color="#3a4a28"
                roughness={1}
                transparent
                opacity={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* === MINI HONDEN === central shrine hall between twin yagura */}
      {/* Stone podium */}
      <mesh position={[0, 0.1, 0]}>
        <townBoxGeometry args={[0.85, 0.2, 0.55]} />
        <meshStandardMaterial color={stoneColor} roughness={0.92} />
      </mesh>
      {/* Wood body */}
      <mesh position={[0, 0.55, 0]}>
        <townBoxGeometry args={[0.75, 0.7, 0.45]} />
        <meshStandardMaterial
          color={isRestored ? '#c8b898' : '#7a6858'}
          roughness={0.9}
        />
      </mesh>
      {/* Doorway recess on +Z face */}
      <mesh position={[0, 0.43, 0.226]}>
        <planeGeometry args={[0.22, 0.46]} />
        <meshStandardMaterial
          color="#1a0808"
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Doorway frame trim */}
      <mesh position={[0, 0.7, 0.232]}>
        <townBoxGeometry args={[0.26, 0.04, 0.012]} />
        <meshStandardMaterial
          color={isRestored ? '#6a4828' : '#3a2818'}
          roughness={0.85}
        />
      </mesh>
      {/* Curved irimoya roof */}
      <mesh position={[0, 1.0, 0]}>
        <townBoxGeometry args={[0.95, 0.18, 0.62]} />
        <meshStandardMaterial
          color={isRestored ? '#3a3838' : '#1a2018'}
          roughness={0.85}
        />
      </mesh>
      {/* Roof ridge cap */}
      <mesh position={[0, 1.12, 0]}>
        <townBoxGeometry args={[0.78, 0.06, 0.5]} />
        <meshStandardMaterial
          color={isRestored ? '#3a3838' : '#1a2018'}
          roughness={0.9}
        />
      </mesh>
      {/* Chigi forked finial — di gable depan */}
      <group position={[0, 1.18, 0.22]}>
        <mesh position={[-0.06, 0.08, 0]} rotation={[0, 0, 0.3]}>
          <townBoxGeometry args={[0.018, 0.18, 0.018]} />
          <meshStandardMaterial
            color={isRestored ? '#5a3a18' : '#3a2818'}
            roughness={0.85}
          />
        </mesh>
        {/* Right fork — broken/missing kalau drought */}
        {isRestored && (
          <mesh position={[0.06, 0.08, 0]} rotation={[0, 0, -0.3]}>
            <townBoxGeometry args={[0.018, 0.18, 0.018]} />
            <meshStandardMaterial color="#5a3a18" roughness={0.85} />
          </mesh>
        )}
      </group>
      {/* Katsuogi (cylindrical logs) — 2 logs di ridge */}
      {[[-0.1, 1.16], [0.1, 1.16]].map(([x2, y2], i) => (
        <mesh
          key={`katsuogi-${i}`}
          position={[x2, y2, 0]}
          rotation={[Math.PI / 2, 0, Math.PI / 2]}
        >
          <townCylinderGeometry args={[0.022, 0.022, 0.35, 8]} />
          <meshStandardMaterial
            color={isRestored ? '#5a3a18' : '#3a2818'}
            roughness={0.85}
          />
        </mesh>
      ))}
      {/* Paper lantern hanging in front of honden (restored only) */}
      {isRestored && (
        <group position={[0, 0.92, 0.32]}>
          <mesh position={[0, 0.06, 0]}>
            <townCylinderGeometry args={[0.005, 0.005, 0.12, 4]} />
            <meshStandardMaterial color="#3a1808" roughness={0.95} />
          </mesh>
          <mesh position={[0, -0.04, 0]}>
            <townCylinderGeometry args={[0.05, 0.05, 0.12, 10]} />
            <meshStandardMaterial
              color="#f4d488"
              emissive="#e89860"
              emissiveIntensity={0.55}
              roughness={0.6}
              transparent
              opacity={0.88}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {/* === SHUMOKU (bell striker) === swing rod hanging di samping
          bonshō (yagura kiri), ref=pendulumRef untuk useFrame swing.
          Replaces gothic pendulum — wooden striker untuk Japanese
          bonshō bell. Drought + restored sama-sama gerak (amplitude
          di useFrame), restored emissive head warmer. */}
      <group ref={pendulumRef} position={[-0.55, 2.05, 0.4]}>
        {/* Suspension peg */}
        <mesh position={[0, 0, -0.02]}>
          <townCylinderGeometry args={[0.018, 0.018, 0.02, 6]} />
          <meshStandardMaterial color="#3a2818" roughness={0.85} />
        </mesh>
        {/* Striker rod */}
        <mesh position={[0, -0.3, 0]}>
          <townCylinderGeometry args={[0.015, 0.018, 0.55, 8]} />
          <meshStandardMaterial
            color={isRestored ? '#7a4818' : '#4a2810'}
            roughness={0.8}
          />
        </mesh>
        {/* Striker head — rounded log end */}
        <mesh position={[0, -0.58, 0]}>
          <sphereGeometry args={[0.045, 10, 8]} />
          <meshStandardMaterial
            color={isRestored ? '#8a5a28' : '#4a3018'}
            emissive={isRestored ? '#c87038' : '#2a1810'}
            emissiveIntensity={isRestored ? 0.28 : 0.05}
            roughness={isRestored ? 0.65 : 0.85}
          />
        </mesh>
      </group>
    </>
  );
  // noBatch: fallback cuma sebentar; kalau ikut digabung StaticBatch,
  // salinannya masih tampil sampai batch dibangun ulang.
  const legacyFallback = (
    <group userData={{ noBatch: true }}>
      {basePlatform}
      {legacyTower}
    </group>
  );

  return (
    <group
      ref={groupRef}
      position={[0, 0, -8]}
      scale={1.7}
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
      {/* Mobile tap-target — tall capsule covering tower height. Scale
          1.7 di outer group apply automatic ke geometry di bawah, jadi
          tap-target footprint juga ikut membesar proporsional. */}
      <mesh position={[0, 1.4, 0]} visible={false}>
        <townCylinderGeometry args={[isMobile ? 1.6 : 1.1, isMobile ? 1.6 : 1.1, 3.4, 8]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Visited halo — bronze ring di base. Hide @ festivalPrep (>=8000) */}
      {visited && !isLocked && armeniacaCount < 8000 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <ringGeometry args={[0.9, 1.1, 32]} />
          <meshStandardMaterial
            color={isRestored ? '#f4d4a0' : '#c8a060'}
            emissive={isRestored ? '#d49060' : '#a87060'}
            emissiveIntensity={0.45}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* === BASE PLATFORM === lebar lebih kecil dari Perpustakaan
          (footprint vertical landmark). Keadaan pulih memakai platform
          batu milik model Blender. */}
      {!isRestored && basePlatform}

      {isLocked ? (
        <>
          {/* === LOCKED STATE: yagura ambruk (Japanese pivot) ===
              Stone base utuh + plaster shaft stub + 2 fallen wooden
              shaft segments tergeletak ke -X. Broken sōrin di tanah. */}
          {/* Stub base — ishigaki masonry stone */}
          <mesh position={[0, 0.3, 0]}>
            <townBoxGeometry args={[0.5, 0.4, 0.5]} />
            <meshStandardMaterial
              color={stoneColor}
              roughness={0.95}
              transparent
              opacity={baseOpacity}
            />
          </mesh>
          {/* Plaster shaft stub (broken short) */}
          <mesh position={[0, 0.7, 0]}>
            <townBoxGeometry args={[0.34, 0.4, 0.34]} />
            <meshStandardMaterial
              color="#7a6858"
              roughness={0.95}
              transparent
              opacity={baseOpacity}
            />
          </mesh>
          {/* Fallen wooden shaft segment 1 — ke -X */}
          <mesh position={[-0.9, 0.2, 0.1]} rotation={[0, 0.15, Math.PI / 2.2]}>
            <townBoxGeometry args={[0.32, 0.85, 0.32]} />
            <meshStandardMaterial
              color="#7a6858"
              roughness={0.95}
              transparent
              opacity={baseOpacity}
            />
          </mesh>
          {/* Fallen wooden shaft segment 2 — lebih jauh */}
          <mesh position={[-1.65, 0.17, 0.18]} rotation={[0, -0.1, Math.PI / 2.3]}>
            <townBoxGeometry args={[0.28, 0.7, 0.28]} />
            <meshStandardMaterial
              color="#7a6858"
              roughness={0.95}
              transparent
              opacity={baseOpacity}
            />
          </mesh>
          {/* Fallen sōrin shaft + broken jewel */}
          <mesh position={[-2.15, 0.06, 0.22]} rotation={[Math.PI / 2, 0, 0.3]}>
            <townCylinderGeometry args={[0.022, 0.022, 0.5, 6]} />
            <meshStandardMaterial
              color="#3a2818"
              roughness={0.95}
              transparent
              opacity={baseOpacity}
            />
          </mesh>
          <mesh position={[-2.4, 0.05, 0.25]}>
            <sphereGeometry args={[0.04, 8, 6]} />
            <meshStandardMaterial
              color="#5a4838"
              roughness={0.95}
              transparent
              opacity={baseOpacity}
            />
          </mesh>
          {/* Lock cube floating */}
          <mesh position={[0, 1.0, 0.6]}>
            <townBoxGeometry args={[0.22, 0.2, 0.12]} />
            <meshStandardMaterial color="#5a5048" roughness={1} />
          </mesh>
          <mesh position={[0, 1.15, 0.6]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.06, 0.018, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#5a5048" roughness={1} />
          </mesh>
        </>
      ) : isRestored ? (
        <MenaraJamBoundary fallback={legacyFallback}>
          <Suspense fallback={legacyFallback}>
            <MenaraJamModel night={1 - golden} hovered={hovered} />
          </Suspense>
        </MenaraJamBoundary>
      ) : (
        legacyTower
      )}

      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, isLocked ? 1.4 : 3.55, 0]} center distanceFactor={10} occlude={false}>
          <div
            className={`text-center pointer-events-none select-none whitespace-nowrap transition-all duration-300 ease-out ${
              hovered && !isLocked ? '-translate-y-1' : ''
            }`}
          >
            <div
              className={`text-xs font-medium tracking-wide transition-colors ${
                isLocked
                  ? 'text-white/45'
                  : hovered
                  ? 'text-white'
                  : 'text-white/80'
              }`}
            >
              Menara Jam
            </div>
            <div
              className={`text-[10px] mt-0.5 uppercase tracking-[0.15em] transition-colors ${
                isLocked
                  ? 'text-white/30'
                  : hovered
                  ? 'text-amber-200/85'
                  : 'text-white/55'
              }`}
            >
              {sublabel}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
