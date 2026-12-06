/**
 * Peta — Landmark Perpustakaan (Arsip).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import ArsipModel, { ArsipBoundary } from '../ArsipModel';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { stoneLanternGeometries } from '../../kit/stoneLantern';
import { komainuGeometry } from '../../kit/komainuKit';
import { lerp } from '../mathUtil';

// PetaArsip — petak r2 di sisi timur peta (x=+7), mirror Telaga di
// barat. 3 state berdasarkan tree support count:
//   locked   (count < 5000)  — bangunan ruin muted opacity + lock cube,
//                              interior buku & glow disembunyiin
//   drought  (5000-6999)     — bangunan ruin full opacity, atap jebol,
//                              doorway + buku interior keliatan tapi gelap
//   restored (>=7000)        — bangunan MEGAH baru: stone-cream taller
//                              walls + 2 column flanking doorway + dome
//                              di atas tengah + stained-glass window
//                              dgn cross trim + 2 hanging lantern warm
//                              glow. Mini-scar (notch pojok atap NW)
//                              sengaja disisain — "yang bertahan, bukan
//                              yang utuh dari awal".
export const PetaArsip = ({
  hovered,
  visited = false,
  isMobile = false,
  petakState = 'locked',
  modalOpen = false,
  armeniacaCount = 0,
  golden = 1,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const groupRef = useRef();
  // Malam (0 siang, 1 malam) dibaca ArsipModel tiap frame lewat ref, supaya
  // bangunan yang di-memo tidak dirender ulang saat jam berganti.
  const nightRef = useRef(1 - golden);
  useEffect(() => {
    nightRef.current = 1 - golden;
  }, [golden]);
  const windowMatRef = useRef();
  const lanternMatRefs = useRef([]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetY = hovered && petakState !== 'locked' ? 0.25 : 0;
      const factor = Math.min(delta * 8, 1);
      groupRef.current.position.y = lerp(
        groupRef.current.position.y,
        targetY,
        factor,
      );
    }
    if (windowMatRef.current && petakState === 'restored') {
      const t = state.clock.elapsedTime;
      // Stained-glass slow shimmer — emissive pulse around 0.45 baseline.
      windowMatRef.current.emissiveIntensity =
        0.45 + Math.sin(t * 0.6) * 0.1;
    }
    // Lantern flicker — 2 phase-offset oscillations supaya gak in-sync,
    // kerasa kayak api beneran, bukan LED uniform.
    if (petakState === 'restored') {
      const t = state.clock.elapsedTime;
      lanternMatRefs.current.forEach((mat, i) => {
        if (!mat) return;
        mat.emissiveIntensity =
          0.65 + Math.sin(t * 2.3 + i * 1.7) * 0.18;
      });
    }
  });

  // Locked: building muted (translucent), interior decals hidden, lock cube
  // di depan doorway. Mirror PetaTelaga locked treatment.
  const baseOpacity = petakState === 'locked' ? 0.55 : 1;
  const isLocked = petakState === 'locked';
  const isRestored = petakState === 'restored';

  // Bangunan (±2.500 baris JSX) tidak bergantung pada hover. Di-memo supaya
  // hover hanya memperbarui label dan efek terangkat (useFrame); dulu tiap
  // hover merender ulang seluruh bangunan (25–50 ms per hover di dev).
  const building = useMemo(() => {
    // Bangunan JSX lama (keadaan pulih), sekarang hanya cadangan ArsipModel.
    const legacyBuilding = isRestored ? (
      <>
            {/* === ISHIDAN STONE PLATFORM === */}
            {/* Tier 1 (lower stone step) — wider */}
            <mesh position={[0, 0.04, 0]}>
              <townBoxGeometry args={[2.2, 0.08, 1.9]} />
              <meshStandardMaterial color="#7a6858" roughness={0.92} />
            </mesh>
            {/* Tier 2 (upper stone step) */}
            <mesh position={[0, 0.12, 0]}>
              <townBoxGeometry args={[2.0, 0.08, 1.7]} />
              <meshStandardMaterial color="#8a7868" roughness={0.92} />
            </mesh>
            {/* === ENGAWA WOOD DECK === */}
            {/* Wooden veranda floor di atas stone platform */}
            <mesh position={[0, 0.21, 0]}>
              <townBoxGeometry args={[1.85, 0.04, 1.55]} />
              <meshStandardMaterial color="#5a3818" roughness={0.88} />
            </mesh>
            {/* === LIT THRESHOLD GLOW === Warm emissive strip di engawa
                tepat depan entrance (z=-0.25..0.25 di x=-0.75), kerasa
                "ada cahaya hangat mengalir keluar dari pintu." */}
            <mesh position={[-0.78, 0.235, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.55, 0.18]} />
              <meshStandardMaterial
                color="#f8d098"
                emissive="#e89858"
                emissiveIntensity={0.65}
                roughness={0.5}
                toneMapped={false}
                side={2}
              />
            </mesh>
            {/* Soft falloff outer glow */}
            <mesh position={[-0.9, 0.232, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.72, 0.32]} />
              <meshStandardMaterial
                color="#f4b878"
                emissive="#c87838"
                emissiveIntensity={0.28}
                roughness={0.5}
                transparent
                opacity={0.55}
                toneMapped={false}
                side={2}
              />
            </mesh>
            {/* Plank lines tipis di engawa (2 strips kayu) */}
            {[-0.5, 0, 0.5].map((z, i) => (
              <mesh key={`plank-${i}`} position={[0, 0.232, z]}>
                <townBoxGeometry args={[1.83, 0.004, 0.012]} />
                <meshStandardMaterial color="#3a2010" roughness={0.95} />
              </mesh>
            ))}
            {/* === ENGAWA RAILING (kōran balustrade) ===
                Wooden rail mengelilingi engawa edge (kecuali front entrance
                x=-0.93 yang punya gap di z=±0.4 utk akses). Top rail +
                6 baluster vertikal per sisi. Kerasa "veranda beneran"
                bukan cuma deck terbuka. */}
            {/* Top rail back (x=+0.93, sisi +X) */}
            <mesh position={[0.93, 0.34, 0]}>
              <townBoxGeometry args={[0.035, 0.025, 1.56]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            {/* Top rail kanan (z=+0.78, sisi +Z) */}
            <mesh position={[0, 0.34, 0.78]}>
              <townBoxGeometry args={[1.86, 0.025, 0.035]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            {/* Top rail kiri (z=-0.78, sisi -Z) */}
            <mesh position={[0, 0.34, -0.78]}>
              <townBoxGeometry args={[1.86, 0.025, 0.035]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            {/* Front rail — outer segments only (gap di z=-0.4..0.4 utk
                entrance access). Slot kiri (z=-0.78..-0.4) & kanan
                (z=0.4..0.78). */}
            <mesh position={[-0.93, 0.34, -0.59]}>
              <townBoxGeometry args={[0.035, 0.025, 0.38]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            <mesh position={[-0.93, 0.34, 0.59]}>
              <townBoxGeometry args={[0.035, 0.025, 0.38]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            {/* Balusters belakang (x=+0.93) */}
            {[-0.65, -0.35, -0.05, 0.25, 0.55].map((z, i) => (
              <mesh key={`bal-b${i}`} position={[0.93, 0.29, z]}>
                <townBoxGeometry args={[0.018, 0.13, 0.018]} />
                <meshStandardMaterial color="#3a2010" roughness={0.92} />
              </mesh>
            ))}
            {/* Balusters sisi +Z (z=0.78) */}
            {[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => (
              <mesh key={`bal-r${i}`} position={[x, 0.29, 0.78]}>
                <townBoxGeometry args={[0.018, 0.13, 0.018]} />
                <meshStandardMaterial color="#3a2010" roughness={0.92} />
              </mesh>
            ))}
            {/* Balusters sisi -Z (z=-0.78) */}
            {[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => (
              <mesh key={`bal-l${i}`} position={[x, 0.29, -0.78]}>
                <townBoxGeometry args={[0.018, 0.13, 0.018]} />
                <meshStandardMaterial color="#3a2010" roughness={0.92} />
              </mesh>
            ))}
            {/* Balusters front-outer (di luar entrance gap) */}
            {[-0.7, -0.5].map((z, i) => (
              <mesh key={`bal-fl${i}`} position={[-0.93, 0.29, z]}>
                <townBoxGeometry args={[0.018, 0.13, 0.018]} />
                <meshStandardMaterial color="#3a2010" roughness={0.92} />
              </mesh>
            ))}
            {[0.5, 0.7].map((z, i) => (
              <mesh key={`bal-fr${i}`} position={[-0.93, 0.29, z]}>
                <townBoxGeometry args={[0.018, 0.13, 0.018]} />
                <meshStandardMaterial color="#3a2010" roughness={0.92} />
              </mesh>
            ))}

            {/* === LOWER TIER WALLS === */}
            {/* 4 corner hashira posts dark wood */}
            {[
              [-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6],
            ].map(([x, z], i) => (
              <React.Fragment key={`hashira-${i}`}>
                <mesh position={[x, 0.66, z]}>
                  <townBoxGeometry args={[0.09, 0.86, 0.09]} />
                  <meshStandardMaterial color="#2a1810" roughness={0.92} />
                </mesh>
                {/* Brass joint ring tengah hashira — kerasa "ikat besi
                    decorative" antar kayu sambungan */}
                <mesh position={[x, 0.66, z]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.052, 0.008, 4, 8]} />
                  <meshStandardMaterial
                    color="#8a6028"
                    emissive="#5a3018"
                    emissiveIntensity={0.18}
                    metalness={0.5}
                    roughness={0.55}
                  />
                </mesh>
                {/* Brass joint ring bawah (0.32y) */}
                <mesh position={[x, 0.32, z]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.052, 0.008, 4, 8]} />
                  <meshStandardMaterial
                    color="#8a6028"
                    emissive="#5a3018"
                    emissiveIntensity={0.18}
                    metalness={0.5}
                    roughness={0.55}
                  />
                </mesh>
                {/* Brass joint ring atas (1.0y) */}
                <mesh position={[x, 1.0, z]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.052, 0.008, 4, 8]} />
                  <meshStandardMaterial
                    color="#8a6028"
                    emissive="#5a3018"
                    emissiveIntensity={0.18}
                    metalness={0.5}
                    roughness={0.55}
                  />
                </mesh>
              </React.Fragment>
            ))}
            {/* 2 mid-front posts flanking entrance opening */}
            {[-0.25, 0.25].map((z, i) => (
              <mesh key={`mfp-${i}`} position={[-0.7, 0.66, z]}>
                <townBoxGeometry args={[0.08, 0.86, 0.08]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}

            {/* Top lintel (kabuki nukigi) — horizontal beam spanning front
                tepat di bawah eave */}
            <mesh position={[-0.7, 1.06, 0]}>
              <townBoxGeometry args={[0.07, 0.07, 1.32]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>
            {/* Side lintels (kanan, belakang) untuk frame yang sama */}
            <mesh position={[0.7, 1.06, 0]}>
              <townBoxGeometry args={[0.07, 0.07, 1.32]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>
            <mesh position={[0, 1.06, -0.6]}>
              <townBoxGeometry args={[1.34, 0.07, 0.07]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>
            <mesh position={[0, 1.06, 0.6]}>
              <townBoxGeometry args={[1.34, 0.07, 0.07]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>

            {/* === SHOJI PANELS === cream paper warm dgn subtle inner glow */}
            {/* Right side wall (x=0.7 face) */}
            <mesh position={[0.685, 0.66, 0]}>
              <townBoxGeometry args={[0.03, 0.82, 1.16]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.18}
                toneMapped={false}
              />
            </mesh>
            {/* Kumiko grid right — 3 vertical mullions */}
            {[-0.36, 0, 0.36].map((z, i) => (
              <mesh key={`kr-v${i}`} position={[0.7, 0.66, z]}>
                <townBoxGeometry args={[0.035, 0.82, 0.022]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}
            {/* Kumiko grid right — 2 horizontal */}
            {[0.4, 0.85].map((y, i) => (
              <mesh key={`kr-h${i}`} position={[0.7, y, 0]}>
                <townBoxGeometry args={[0.035, 0.022, 1.18]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}

            {/* Back wall shoji */}
            <mesh position={[0, 0.66, 0.585]}>
              <townBoxGeometry args={[1.36, 0.82, 0.03]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.16}
                toneMapped={false}
              />
            </mesh>
            {/* Kumiko grid back */}
            {[-0.45, 0, 0.45].map((x, i) => (
              <mesh key={`kb-v${i}`} position={[x, 0.66, 0.6]}>
                <townBoxGeometry args={[0.022, 0.82, 0.035]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}
            {[0.4, 0.85].map((y, i) => (
              <mesh key={`kb-h${i}`} position={[0, y, 0.6]}>
                <townBoxGeometry args={[1.38, 0.022, 0.035]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}

            {/* Back wall front side (z=-0.6) — same shoji + kumiko */}
            <mesh position={[0, 0.66, -0.585]}>
              <townBoxGeometry args={[1.36, 0.82, 0.03]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.16}
                toneMapped={false}
              />
            </mesh>
            {[-0.45, 0, 0.45].map((x, i) => (
              <mesh key={`kf-v${i}`} position={[x, 0.66, -0.6]}>
                <townBoxGeometry args={[0.022, 0.82, 0.035]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}
            {[0.4, 0.85].map((y, i) => (
              <mesh key={`kf-h${i}`} position={[0, y, -0.6]}>
                <townBoxGeometry args={[1.38, 0.022, 0.035]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}

            {/* Front face shoji panels flanking entrance opening */}
            {/* Panel z=-0.45 (kiri entrance) */}
            <mesh position={[-0.685, 0.66, -0.45]}>
              <townBoxGeometry args={[0.03, 0.82, 0.32]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.18}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-0.7, 0.66, -0.45]}>
              <townBoxGeometry args={[0.025, 0.82, 0.025]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>
            <mesh position={[-0.7, 0.4, -0.45]}>
              <townBoxGeometry args={[0.035, 0.022, 0.34]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>
            {/* Panel z=0.45 (kanan entrance) */}
            <mesh position={[-0.685, 0.66, 0.45]}>
              <townBoxGeometry args={[0.03, 0.82, 0.32]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.18}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-0.7, 0.66, 0.45]}>
              <townBoxGeometry args={[0.025, 0.82, 0.025]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>
            <mesh position={[-0.7, 0.4, 0.45]}>
              <townBoxGeometry args={[0.035, 0.022, 0.34]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} />
            </mesh>

            {/* Doma threshold step — wood gelap di entrance opening, kerasa
                "masuk ke tatami zone" */}
            <mesh position={[-0.68, 0.24, 0]}>
              <townBoxGeometry args={[0.16, 0.06, 0.5]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>

            {/* === GENKAN STONE STAIRS === 3 batu stone stair lebar
                turun dari engawa ke ground, di luar platform extending -X. */}
            {/* Step 1 (paling tinggi, dekat engawa) */}
            <mesh position={[-1.05, 0.16, 0]}>
              <townBoxGeometry args={[0.16, 0.08, 0.65]} />
              <meshStandardMaterial color="#8a7868" roughness={0.92} />
            </mesh>
            {/* Step 2 */}
            <mesh position={[-1.18, 0.1, 0]}>
              <townBoxGeometry args={[0.16, 0.08, 0.78]} />
              <meshStandardMaterial color="#7a6858" roughness={0.92} />
            </mesh>
            {/* Step 3 (paling bawah, lebar) */}
            <mesh position={[-1.32, 0.04, 0]}>
              <townBoxGeometry args={[0.16, 0.08, 0.92]} />
              <meshStandardMaterial color="#6a5848" roughness={0.92} />
            </mesh>
            {/* Side stone cheek walls flanking steps */}
            <mesh position={[-1.2, 0.16, -0.5]}>
              <townBoxGeometry args={[0.42, 0.16, 0.06]} />
              <meshStandardMaterial color="#6a5848" roughness={0.92} />
            </mesh>
            <mesh position={[-1.2, 0.16, 0.5]}>
              <townBoxGeometry args={[0.42, 0.16, 0.06]} />
              <meshStandardMaterial color="#6a5848" roughness={0.92} />
            </mesh>

            {/* === NOREN CURTAIN === Fabric panel hanging di entrance
                opening atas, di bawah shimenawa. 3 vertical strip dgn
                slight gap antar strip (kerasa kain noren split bawah). */}
            {[-0.18, 0, 0.18].map((z, i) => (
              <mesh key={`noren-${i}`} position={[-0.78, 0.78, z]}>
                <planeGeometry args={[0.16, 0.32]} />
                <meshStandardMaterial
                  color="#5a3038"
                  roughness={0.92}
                  side={2}
                />
              </mesh>
            ))}
            {/* Noren top horizontal rod tipis */}
            <mesh
              position={[-0.78, 0.93, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <townCylinderGeometry args={[0.01, 0.01, 0.5, 6]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            {/* Noren kanji-style mark — small light kanji-ish band di
                tengah panel tengah */}
            <mesh position={[-0.785, 0.78, 0]}>
              <planeGeometry args={[0.07, 0.07]} />
              <meshStandardMaterial
                color="#e8d8b0"
                roughness={0.9}
                side={2}
              />
            </mesh>

            {/* === SHIMENAWA ROPE === Sacred rope across entrance top
                dgn 3 shide paper streamers. Cylinder thick rope di atas
                lintel di z=-0.25 to 0.25 (entrance span). */}
            <mesh
              position={[-0.78, 1.0, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <townCylinderGeometry args={[0.025, 0.025, 0.52, 8]} />
              <meshStandardMaterial color="#d8c490" roughness={0.95} />
            </mesh>
            {/* Slight thicker bulge tengah (twisted rope center bulge) */}
            <mesh
              position={[-0.78, 1.0, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <townCylinderGeometry args={[0.032, 0.032, 0.18, 8]} />
              <meshStandardMaterial color="#c8b480" roughness={0.95} />
            </mesh>
            {/* 3 shide (paper streamer zigzag) hanging dari shimenawa */}
            {[-0.2, 0, 0.2].map((z, i) => (
              <React.Fragment key={`shide-${i}`}>
                <mesh position={[-0.79, 0.92, z]}>
                  <planeGeometry args={[0.06, 0.04]} />
                  <meshStandardMaterial
                    color="#f4ece0"
                    roughness={0.9}
                    side={2}
                  />
                </mesh>
                <mesh position={[-0.79, 0.87, z]}>
                  <planeGeometry args={[0.05, 0.04]} />
                  <meshStandardMaterial
                    color="#f4ece0"
                    roughness={0.9}
                    side={2}
                  />
                </mesh>
                <mesh position={[-0.79, 0.82, z]}>
                  <planeGeometry args={[0.04, 0.04]} />
                  <meshStandardMaterial
                    color="#f4ece0"
                    roughness={0.9}
                    side={2}
                  />
                </mesh>
              </React.Fragment>
            ))}

            {/* === LOWER TIER ROOF (ge-yane) === */}
            {/* Exposed taruki rafters under eave (4 sisi) — visible kayu
                beam ends pointing out, tradition di Japanese pagoda */}
            {[-0.45, -0.15, 0.15, 0.45].map((z, i) => (
              <React.Fragment key={`taruki-${i}`}>
                <mesh position={[-1.0, 1.16, z]}>
                  <townBoxGeometry args={[0.7, 0.04, 0.04]} />
                  <meshStandardMaterial color="#3a2418" roughness={0.92} />
                </mesh>
                <mesh position={[1.0, 1.16, z]}>
                  <townBoxGeometry args={[0.7, 0.04, 0.04]} />
                  <meshStandardMaterial color="#3a2418" roughness={0.92} />
                </mesh>
              </React.Fragment>
            ))}
            {[-0.55, -0.25, 0.05, 0.35].map((x, i) => (
              <React.Fragment key={`taruki-z-${i}`}>
                <mesh position={[x, 1.16, -0.9]}>
                  <townBoxGeometry args={[0.04, 0.04, 0.7]} />
                  <meshStandardMaterial color="#3a2418" roughness={0.92} />
                </mesh>
                <mesh position={[x, 1.16, 0.9]}>
                  <townBoxGeometry args={[0.04, 0.04, 0.7]} />
                  <meshStandardMaterial color="#3a2418" roughness={0.92} />
                </mesh>
              </React.Fragment>
            ))}

            {/* Main lower roof slab — dark gray-blue kawara, wide eave */}
            <mesh position={[0, 1.24, 0]}>
              <townBoxGeometry args={[1.95, 0.07, 1.75]} />
              <meshStandardMaterial color="#3a3540" roughness={0.88} />
            </mesh>
            {/* Kawara tile rows visible at top — 5 horizontal strips
                (membentuk look genteng) */}
            {[-0.66, -0.32, 0, 0.32, 0.66].map((z, i) => (
              <mesh key={`kawara-${i}`} position={[0, 1.285, z]}>
                <townBoxGeometry args={[1.92, 0.018, 0.1]} />
                <meshStandardMaterial color="#4a4550" roughness={0.88} />
              </mesh>
            ))}
            {/* === HAN-MARU EAVE TILE CAPS === Semicircular tile ends
                visible di bottom edge of roof — signature kawarabuki
                Japanese roof detail. Row di setiap sisi eave (4 sisi). */}
            {/* Front edge eave caps (x=-0.95) */}
            {[-0.85, -0.6, -0.35, -0.1, 0.15, 0.4, 0.65, 0.85].map((z, i) => (
              <mesh
                key={`hm-f${i}`}
                position={[-0.95, 1.205, z]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <townCylinderGeometry args={[0.024, 0.024, 0.05, 6, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#3a3540" roughness={0.85} />
              </mesh>
            ))}
            {/* Back edge eave caps (x=+0.95) */}
            {[-0.85, -0.6, -0.35, -0.1, 0.15, 0.4, 0.65, 0.85].map((z, i) => (
              <mesh
                key={`hm-b${i}`}
                position={[0.95, 1.205, z]}
                rotation={[0, 0, -Math.PI / 2]}
              >
                <townCylinderGeometry args={[0.024, 0.024, 0.05, 6, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#3a3540" roughness={0.85} />
              </mesh>
            ))}
            {/* Side edge eave caps (z=-0.85) */}
            {[-0.85, -0.6, -0.35, -0.1, 0.15, 0.4, 0.65, 0.85].map((x, i) => (
              <mesh
                key={`hm-l${i}`}
                position={[x, 1.205, -0.85]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <townCylinderGeometry args={[0.024, 0.024, 0.05, 6, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#3a3540" roughness={0.85} />
              </mesh>
            ))}
            {/* Side edge eave caps (z=+0.85) */}
            {[-0.85, -0.6, -0.35, -0.1, 0.15, 0.4, 0.65, 0.85].map((x, i) => (
              <mesh
                key={`hm-r${i}`}
                position={[x, 1.205, 0.85]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <townCylinderGeometry args={[0.024, 0.024, 0.05, 6, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#3a3540" roughness={0.85} />
              </mesh>
            ))}
            {/* Roof ridge (mune) — beam tinggi tengah */}
            <mesh position={[0, 1.32, 0]}>
              <townBoxGeometry args={[1.95, 0.04, 0.12]} />
              <meshStandardMaterial color="#2a2530" roughness={0.85} />
            </mesh>
            {/* === SHACHIHOKO === Mythical fish-dolphin sculpture di ridge
                ends (replace plain onigawara). Body curl, tail naik,
                signature Japanese castle/temple roof ornament. Bronze
                accent emissive subtle. */}
            {[-0.95, 0.95].map((x, i) => {
              const dir = x > 0 ? 1 : -1;
              return (
                <React.Fragment key={`shachi-${i}`}>
                  {/* Body — curved hemisphere base (fish body) */}
                  <mesh position={[x, 1.36, 0]}>
                    <sphereGeometry args={[0.07, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    <meshStandardMaterial
                      color="#3a3540"
                      emissive="#5a4018"
                      emissiveIntensity={0.14}
                      metalness={0.35}
                      roughness={0.75}
                    />
                  </mesh>
                  {/* Tail naik vertikal — cone segitiga */}
                  <mesh
                    position={[x + dir * 0.05, 1.46, 0]}
                    rotation={[0, 0, dir * -0.35]}
                  >
                    <coneGeometry args={[0.04, 0.14, 4]} />
                    <meshStandardMaterial
                      color="#3a3540"
                      emissive="#5a4018"
                      emissiveIntensity={0.14}
                      metalness={0.35}
                      roughness={0.75}
                    />
                  </mesh>
                  {/* Mid-body ridge fin atas (small spike) */}
                  <mesh
                    position={[x - dir * 0.02, 1.43, 0]}
                    rotation={[0, 0, dir * 0.15]}
                  >
                    <coneGeometry args={[0.018, 0.06, 4]} />
                    <meshStandardMaterial
                      color="#2a2530"
                      roughness={0.85}
                    />
                  </mesh>
                  {/* Head bulge (mata fish facing outward) */}
                  <mesh position={[x - dir * 0.06, 1.34, 0]}>
                    <sphereGeometry args={[0.025, 6, 5]} />
                    <meshStandardMaterial
                      color="#2a2530"
                      roughness={0.8}
                    />
                  </mesh>
                  {/* Gold accent dot (eye / brass detail) */}
                  <mesh
                    position={[x - dir * 0.075, 1.34, 0.025]}
                  >
                    <sphereGeometry args={[0.008, 5, 4]} />
                    <meshStandardMaterial
                      color="#d4a050"
                      emissive="#a87838"
                      emissiveIntensity={0.4}
                      metalness={0.6}
                      roughness={0.5}
                    />
                  </mesh>
                </React.Fragment>
              );
            })}
            {/* Upturned eave corners (yokoya) — 4 corner wedge angled up,
                kerasa kayak roof corner "ngangkat" matching pagoda style */}
            {[
              { pos: [-0.97, 1.32, -0.87], rot: [0, 0, 0.35] },
              { pos: [-0.97, 1.32, 0.87], rot: [0, 0, 0.35] },
              { pos: [0.97, 1.32, -0.87], rot: [0, 0, -0.35] },
              { pos: [0.97, 1.32, 0.87], rot: [0, 0, -0.35] },
            ].map((c, i) => (
              <mesh key={`yokoya-${i}`} position={c.pos} rotation={c.rot}>
                <townBoxGeometry args={[0.22, 0.04, 0.18]} />
                <meshStandardMaterial color="#3a3540" roughness={0.88} />
              </mesh>
            ))}

            {/* === ROOF CURL CORNER EXTENSIONS === sweeping eave tips
                extending outward+upward dari yokoya corners. Box kecil
                rotated sehingga ujung ngacung ke arah outer atas — kerasa
                kayak corner curl Japanese roof beneran (mirip dengan
                ujung roof Buddhist temple). */}
            {[
              { pos: [-1.06, 1.36, -0.96], rot: [0.5, -0.4, 0.5] },
              { pos: [-1.06, 1.36, 0.96], rot: [-0.5, 0.4, 0.5] },
              { pos: [1.06, 1.36, -0.96], rot: [0.5, 0.4, -0.5] },
              { pos: [1.06, 1.36, 0.96], rot: [-0.5, -0.4, -0.5] },
            ].map((c, i) => (
              <mesh key={`curl-${i}`} position={c.pos} rotation={c.rot}>
                <coneGeometry args={[0.05, 0.22, 4]} />
                <meshStandardMaterial color="#2a2530" roughness={0.85} />
              </mesh>
            ))}

            {/* === VERMILLION RIDGE TOP STRIP === Subtle red accent
                sepanjang ridge mune (kerasa accent Japanese architecture,
                matching torii merah di scene). */}
            <mesh position={[0, 1.34, 0]}>
              <townBoxGeometry args={[1.94, 0.018, 0.03]} />
              <meshStandardMaterial
                color="#a83828"
                emissive="#5a1810"
                emissiveIntensity={0.2}
                roughness={0.7}
              />
            </mesh>
            {/* Onigawara vermillion underline strip kanan-kiri ridge */}
            {[-0.95, 0.95].map((x, i) => (
              <mesh key={`oni-red-${i}`} position={[x, 1.31, 0]}>
                <townBoxGeometry args={[0.082, 0.012, 0.165]} />
                <meshStandardMaterial
                  color="#a83828"
                  emissive="#5a1810"
                  emissiveIntensity={0.18}
                  roughness={0.7}
                />
              </mesh>
            ))}

            {/* === SOFFIT BOARDS UNDER EAVE === Cross beams perpendicular
                di bawah main roof slab — visible under eave dari sudut
                bawah. Kasih kesan "structure" bukan flat slab terbang. */}
            {[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => (
              <mesh key={`soffit-x-${i}`} position={[x, 1.215, 0]}>
                <townBoxGeometry args={[0.025, 0.025, 1.74]} />
                <meshStandardMaterial color="#3a2418" roughness={0.92} />
              </mesh>
            ))}
            {[-0.6, -0.3, 0, 0.3, 0.6].map((z, i) => (
              <mesh key={`soffit-z-${i}`} position={[0, 1.215, z]}>
                <townBoxGeometry args={[1.94, 0.025, 0.025]} />
                <meshStandardMaterial color="#3a2418" roughness={0.92} />
              </mesh>
            ))}

            {/* === FURIN WIND BELLS === 2 small bronze bells hanging dari
                corner eave (front-left + back-right diagonal). Decorative
                Japanese touch — bell + ribbon strip + emissive subtle. */}
            {[
              { pos: [-0.95, 1.18, -0.85] },
              { pos: [0.95, 1.18, 0.85] },
            ].map((c, i) => (
              <React.Fragment key={`furin-${i}`}>
                {/* Cord pendek */}
                <mesh position={[c.pos[0], c.pos[1], c.pos[2]]}>
                  <townBoxGeometry args={[0.005, 0.06, 0.005]} />
                  <meshStandardMaterial color="#2a1810" roughness={0.95} />
                </mesh>
                {/* Bell body hemisphere (dome facing down) */}
                <mesh position={[c.pos[0], c.pos[1] - 0.06, c.pos[2]]}>
                  <sphereGeometry
                    args={[0.035, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]}
                  />
                  <meshStandardMaterial
                    color="#b88848"
                    emissive="#6a4018"
                    emissiveIntensity={0.2}
                    metalness={0.55}
                    roughness={0.5}
                  />
                </mesh>
                {/* Bell clapper drop */}
                <mesh position={[c.pos[0], c.pos[1] - 0.1, c.pos[2]]}>
                  <sphereGeometry args={[0.01, 6, 5]} />
                  <meshStandardMaterial color="#3a2010" roughness={0.9} />
                </mesh>
                {/* Ribbon strip (tanzaku) — strip kertas panjang vertikal */}
                <mesh position={[c.pos[0], c.pos[1] - 0.16, c.pos[2]]}>
                  <planeGeometry args={[0.025, 0.1]} />
                  <meshStandardMaterial
                    color="#f4ece0"
                    roughness={0.9}
                    side={2}
                  />
                </mesh>
              </React.Fragment>
            ))}

            {/* === UPPER TIER === (smaller, mirror konstruksi lower) */}
            {/* Upper walls — smaller cube body */}
            {/* Corner hashira atas */}
            {[
              [-0.35, -0.32], [0.35, -0.32], [-0.35, 0.32], [0.35, 0.32],
            ].map(([x, z], i) => (
              <mesh key={`uhash-${i}`} position={[x, 1.55, z]}>
                <townBoxGeometry args={[0.06, 0.5, 0.06]} />
                <meshStandardMaterial color="#2a1810" roughness={0.92} />
              </mesh>
            ))}
            {/* Upper shoji wall 4 sisi */}
            <mesh position={[0.345, 1.55, 0]}>
              <townBoxGeometry args={[0.025, 0.46, 0.62]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.2}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-0.345, 1.55, 0]}>
              <townBoxGeometry args={[0.025, 0.46, 0.62]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.2}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 1.55, 0.315]}>
              <townBoxGeometry args={[0.7, 0.46, 0.025]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.2}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 1.55, -0.315]}>
              <townBoxGeometry args={[0.7, 0.46, 0.025]} />
              <meshStandardMaterial
                color="#f0e0c0"
                roughness={0.85}
                emissive="#e8c890"
                emissiveIntensity={0.2}
                toneMapped={false}
              />
            </mesh>
            {/* Kumiko upper — 1 vertikal + 1 horizontal di tiap shoji */}
            {[
              { pos: [0.355, 1.55, 0] },
              { pos: [-0.355, 1.55, 0] },
            ].map((c, i) => (
              <mesh key={`uk-v${i}`} position={c.pos}>
                <townBoxGeometry args={[0.028, 0.46, 0.02]} />
                <meshStandardMaterial color="#2a1810" />
              </mesh>
            ))}
            <mesh position={[0, 1.55, 0.328]}>
              <townBoxGeometry args={[0.7, 0.46, 0.02]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
            <mesh position={[0, 1.55, -0.328]}>
              <townBoxGeometry args={[0.7, 0.46, 0.02]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
            {/* Horizontal kumiko line tengah */}
            <mesh position={[0, 1.55, 0]}>
              <townBoxGeometry args={[0.74, 0.02, 0.68]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>

            {/* Upper roof slab — smaller, same dark kawara */}
            <mesh position={[0, 1.82, 0]}>
              <townBoxGeometry args={[1.0, 0.06, 0.94]} />
              <meshStandardMaterial color="#3a3540" roughness={0.88} />
            </mesh>
            {/* === HAFU BARGEBOARDS === Triangular gable trim di sisi
                upper tier (kanan-kiri sisi -X & +X), kerasa carved wood
                ornament Japanese hall. */}
            {[-0.5, 0.5].map((x, i) => (
              <React.Fragment key={`hafu-${i}`}>
                {/* Upper diagonal bargeboard kiri segitiga */}
                <mesh
                  position={[x, 1.85, -0.45]}
                  rotation={[Math.PI / 2, 0, x > 0 ? -0.4 : 0.4]}
                >
                  <planeGeometry args={[0.42, 0.16]} />
                  <meshStandardMaterial color="#3a2010" roughness={0.92} side={2} />
                </mesh>
                {/* Carved emblem (kamon) — small disc tengah hafu */}
                <mesh
                  position={[x * 1.08, 1.86, -0.45]}
                  rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
                >
                  <circleGeometry args={[0.05, 12]} />
                  <meshStandardMaterial
                    color="#b88840"
                    emissive="#6a4018"
                    emissiveIntensity={0.22}
                    metalness={0.5}
                    roughness={0.55}
                    toneMapped={false}
                  />
                </mesh>
                {/* Inner kamon ring detail */}
                <mesh
                  position={[x * 1.085, 1.86, -0.45]}
                  rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
                >
                  <ringGeometry args={[0.022, 0.028, 12]} />
                  <meshStandardMaterial
                    color="#5a3018"
                    roughness={0.7}
                  />
                </mesh>
              </React.Fragment>
            ))}

            {/* Upper kawara rows */}
            {[-0.32, 0, 0.32].map((z, i) => (
              <mesh key={`ukawara-${i}`} position={[0, 1.86, z]}>
                <townBoxGeometry args={[0.98, 0.015, 0.1]} />
                <meshStandardMaterial color="#4a4550" roughness={0.88} />
              </mesh>
            ))}
            {/* Upper han-maru eave tile caps — smaller row di edge atas */}
            {[-0.4, -0.2, 0, 0.2, 0.4].map((z, i) => (
              <React.Fragment key={`uhm-${i}`}>
                <mesh
                  position={[-0.49, 1.79, z]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <townCylinderGeometry args={[0.018, 0.018, 0.04, 5, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#3a3540" roughness={0.85} />
                </mesh>
                <mesh
                  position={[0.49, 1.79, z]}
                  rotation={[0, 0, -Math.PI / 2]}
                >
                  <townCylinderGeometry args={[0.018, 0.018, 0.04, 5, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#3a3540" roughness={0.85} />
                </mesh>
              </React.Fragment>
            ))}
            {[-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => (
              <React.Fragment key={`uhm-z${i}`}>
                <mesh
                  position={[x, 1.79, -0.46]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <townCylinderGeometry args={[0.018, 0.018, 0.04, 5, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#3a3540" roughness={0.85} />
                </mesh>
                <mesh
                  position={[x, 1.79, 0.46]}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <townCylinderGeometry args={[0.018, 0.018, 0.04, 5, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#3a3540" roughness={0.85} />
                </mesh>
              </React.Fragment>
            ))}
            {/* Upper roof ridge */}
            <mesh position={[0, 1.89, 0]}>
              <townBoxGeometry args={[1.0, 0.035, 0.1]} />
              <meshStandardMaterial color="#2a2530" roughness={0.85} />
            </mesh>
            {/* Upper upturned corners */}
            {[
              { pos: [-0.5, 1.88, -0.46], rot: [0, 0, 0.35] },
              { pos: [-0.5, 1.88, 0.46], rot: [0, 0, 0.35] },
              { pos: [0.5, 1.88, -0.46], rot: [0, 0, -0.35] },
              { pos: [0.5, 1.88, 0.46], rot: [0, 0, -0.35] },
            ].map((c, i) => (
              <mesh key={`uyokoya-${i}`} position={c.pos} rotation={c.rot}>
                <townBoxGeometry args={[0.18, 0.035, 0.15]} />
                <meshStandardMaterial color="#3a3540" roughness={0.88} />
              </mesh>
            ))}

            {/* === FINIAL (sōrin) === bronze pinnacle on top, 5-part
                konstruksi tradisional: fukubachi lotus base, kurin rings,
                suiren parasol disc, ryūsha & hoju apex jewel. */}
            {/* Fukubachi — lotus base disc */}
            <mesh position={[0, 1.94, 0]}>
              <townCylinderGeometry args={[0.08, 0.1, 0.04, 12]} />
              <meshStandardMaterial color="#6a4828" roughness={0.7} />
            </mesh>
            {/* Inverted bowl cap atas lotus base */}
            <mesh position={[0, 1.98, 0]}>
              <townCylinderGeometry args={[0.06, 0.075, 0.025, 12]} />
              <meshStandardMaterial color="#7a5038" roughness={0.7} />
            </mesh>
            {/* Vertical spire shaft */}
            <mesh position={[0, 2.14, 0]}>
              <townCylinderGeometry args={[0.018, 0.022, 0.38, 8]} />
              <meshStandardMaterial
                color="#8a6028"
                emissive="#5a3018"
                emissiveIntensity={0.18}
                metalness={0.5}
                roughness={0.55}
              />
            </mesh>
            {/* 4 horizontal ring (kurin) di shaft, spread merata */}
            {[2.02, 2.12, 2.22, 2.32].map((y, i) => (
              <mesh key={`kurin-${i}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.05, 0.012, 6, 14]} />
                <meshStandardMaterial
                  color="#a87838"
                  emissive="#6a4018"
                  emissiveIntensity={0.22}
                  metalness={0.55}
                  roughness={0.5}
                />
              </mesh>
            ))}
            {/* Suiren parasol disc — thin flat ring lebih lebar di tengah
                shaft, kerasa "umbrella ornamental." */}
            <mesh position={[0, 2.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.075, 0.005, 4, 16]} />
              <meshStandardMaterial
                color="#b88840"
                emissive="#6a4018"
                emissiveIntensity={0.3}
                metalness={0.55}
                roughness={0.55}
              />
            </mesh>
            {/* Ryūsha — water flame ornament below jewel (small cone) */}
            <mesh position={[0, 2.39, 0]}>
              <coneGeometry args={[0.028, 0.06, 6]} />
              <meshStandardMaterial
                color="#c89040"
                emissive="#a87038"
                emissiveIntensity={0.4}
                metalness={0.55}
                roughness={0.5}
              />
            </mesh>
            {/* Apex hoju jewel — sphere dgn glow paling kuat */}
            <mesh position={[0, 2.44, 0]}>
              <sphereGeometry args={[0.045, 8, 6]} />
              <meshStandardMaterial
                color="#f4c060"
                emissive="#e8a838"
                emissiveIntensity={0.6}
                metalness={0.55}
                roughness={0.4}
                toneMapped={false}
              />
            </mesh>
            {/* Small pointed tip on top of jewel */}
            <mesh position={[0, 2.49, 0]}>
              <coneGeometry args={[0.012, 0.04, 6]} />
              <meshStandardMaterial
                color="#c89040"
                emissive="#a87038"
                emissiveIntensity={0.4}
                metalness={0.55}
                roughness={0.45}
              />
            </mesh>

            {/* === HANGING CHOCHIN (paper lantern) at entrance === */}
            {/* Refs preserved untuk flicker animation — wire ke chochin */}
            {[-0.55, 0.55].map((z, i) => (
              <React.Fragment key={`chochin-${i}`}>
                {/* Cord dari lintel */}
                <mesh position={[-0.95, 1.0, z]}>
                  <townBoxGeometry args={[0.008, 0.16, 0.008]} />
                  <meshStandardMaterial color="#2a1810" roughness={0.95} />
                </mesh>
                {/* Top cap kayu */}
                <mesh position={[-0.95, 0.92, z]}>
                  <townCylinderGeometry args={[0.065, 0.055, 0.025, 10]} />
                  <meshStandardMaterial color="#3a1810" roughness={0.85} />
                </mesh>
                {/* Body chochin — barrel paper (cylinder) warm glow */}
                <mesh position={[-0.95, 0.83, z]}>
                  <townCylinderGeometry args={[0.085, 0.085, 0.16, 12]} />
                  <meshStandardMaterial
                    ref={(el) => (lanternMatRefs.current[i] = el)}
                    color="#f4b478"
                    emissive="#e89858"
                    emissiveIntensity={0.7}
                    roughness={0.5}
                    toneMapped={false}
                  />
                </mesh>
                {/* Bamboo ring strips horizontal (3 rings di body) */}
                {[0.78, 0.83, 0.88].map((y, j) => (
                  <mesh
                    key={`cring-${j}`}
                    position={[-0.95, y, z]}
                    rotation={[Math.PI / 2, 0, 0]}
                  >
                    <torusGeometry args={[0.086, 0.005, 4, 10]} />
                    <meshStandardMaterial color="#4a2818" roughness={0.9} />
                  </mesh>
                ))}
                {/* Kanji stripe — vertical dark band di tengah chochin
                    (kerasa "ada tulisan" tradisional) */}
                <mesh position={[-1.04, 0.83, z]}>
                  <planeGeometry args={[0.04, 0.13]} />
                  <meshStandardMaterial
                    color="#3a1810"
                    roughness={0.9}
                    side={2}
                  />
                </mesh>
                {/* Bottom cap kayu */}
                <mesh position={[-0.95, 0.74, z]}>
                  <townCylinderGeometry args={[0.065, 0.055, 0.025, 10]} />
                  <meshStandardMaterial color="#3a1810" roughness={0.85} />
                </mesh>
                {/* Small tassel di bawah */}
                <mesh position={[-0.95, 0.69, z]}>
                  <townBoxGeometry args={[0.01, 0.06, 0.01]} />
                  <meshStandardMaterial color="#8a2030" roughness={0.95} />
                </mesh>
              </React.Fragment>
            ))}

            {/* === HENKAKU PLAQUE === Wooden sign above entrance dgn kanji vibe */}
            <mesh position={[-0.74, 1.16, 0]}>
              <townBoxGeometry args={[0.025, 0.18, 0.5]} />
              <meshStandardMaterial color="#3a2010" roughness={0.92} />
            </mesh>
            {/* Plaque inner light panel — kerasa "ada tulisan" via warm strip */}
            <mesh position={[-0.755, 1.16, 0]}>
              <planeGeometry args={[0.45, 0.13]} />
              <meshStandardMaterial
                color="#e8c890"
                emissive="#a87838"
                emissiveIntensity={0.18}
                roughness={0.5}
                toneMapped={false}
              />
            </mesh>

            {/* === SIDE GLOW WINDOW === (preserve windowMatRef untuk shimmer)
                Shoji panel di sisi kanan (east) yg glow lebih kuat — kerasa
                "ada cahaya tatami glow dari dalam." */}
            <mesh position={[0.715, 0.6, 0]}>
              <townBoxGeometry args={[0.025, 0.5, 0.5]} />
              <meshStandardMaterial
                ref={windowMatRef}
                color="#f4d098"
                emissive="#e8a868"
                emissiveIntensity={0.5}
                roughness={0.5}
                toneMapped={false}
              />
            </mesh>
            {/* Kumiko mullion grid 3x3 panel di window glow */}
            <mesh position={[0.725, 0.6, 0]}>
              <townBoxGeometry args={[0.022, 0.022, 0.5]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
            <mesh position={[0.725, 0.78, 0]}>
              <townBoxGeometry args={[0.022, 0.022, 0.5]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
            <mesh position={[0.725, 0.42, 0]}>
              <townBoxGeometry args={[0.022, 0.022, 0.5]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
            <mesh position={[0.725, 0.6, -0.16]}>
              <townBoxGeometry args={[0.022, 0.5, 0.022]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
            <mesh position={[0.725, 0.6, 0.16]}>
              <townBoxGeometry args={[0.022, 0.5, 0.022]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>

            {/* === INTERIOR LIT BACKDROP === Warm emissive plane di
                belakang books, visible lewat entrance opening. Kerasa
                "ada cahaya hangat di dalam aula" — silhouette books
                stand out terhadap glow tatami inside. */}
            <mesh position={[0.4, 0.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[1.0, 0.85]} />
              <meshStandardMaterial
                color="#f4c890"
                emissive="#e89858"
                emissiveIntensity={0.45}
                roughness={0.5}
                toneMapped={false}
                side={2}
              />
            </mesh>
            {/* === KAKEMONO HANGING SCROLL === Vertical scroll di back
                wall interior, visible lewat entrance. Long thin panel
                dgn calligraphy-like dark stripe + roller batang atas/bawah. */}
            {/* Scroll body */}
            <mesh position={[0.38, 0.55, -0.15]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.16, 0.45]} />
              <meshStandardMaterial
                color="#e8d8b0"
                emissive="#c8a878"
                emissiveIntensity={0.18}
                roughness={0.88}
                toneMapped={false}
                side={2}
              />
            </mesh>
            {/* Calligraphy stripe tengah */}
            <mesh
              position={[0.378, 0.55, -0.15]}
              rotation={[0, -Math.PI / 2, 0]}
            >
              <planeGeometry args={[0.04, 0.32]} />
              <meshStandardMaterial color="#2a1810" roughness={0.92} side={2} />
            </mesh>
            {/* Roller batang atas */}
            <mesh
              position={[0.378, 0.78, -0.15]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
              <meshStandardMaterial color="#3a2010" roughness={0.9} />
            </mesh>
            {/* Roller batang bawah */}
            <mesh
              position={[0.378, 0.32, -0.15]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
              <meshStandardMaterial color="#3a2010" roughness={0.9} />
            </mesh>
            {/* Hanging cord top tipis */}
            <mesh position={[0.378, 0.88, -0.15]}>
              <townBoxGeometry args={[0.003, 0.2, 0.003]} />
              <meshStandardMaterial color="#5a3018" roughness={0.95} />
            </mesh>
            {/* Tassel knot kecil di ujung bawah scroll */}
            <mesh position={[0.378, 0.28, -0.15]}>
              <sphereGeometry args={[0.012, 6, 5]} />
              <meshStandardMaterial color="#8a4030" roughness={0.9} />
            </mesh>

            {/* === KAKEMONO #2 === Second scroll di sisi z=+0.15
                (paired display tradisional) */}
            <mesh position={[0.38, 0.55, 0.15]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.16, 0.45]} />
              <meshStandardMaterial
                color="#e8d8b0"
                emissive="#c8a878"
                emissiveIntensity={0.18}
                roughness={0.88}
                toneMapped={false}
                side={2}
              />
            </mesh>
            {/* Mini ink wash painting motif (3 horizontal lines tipis) */}
            {[0.62, 0.55, 0.48].map((y, i) => (
              <mesh
                key={`scroll2-line-${i}`}
                position={[0.378, y, 0.15]}
                rotation={[0, -Math.PI / 2, 0]}
              >
                <planeGeometry args={[0.1, 0.012]} />
                <meshStandardMaterial color="#3a2818" roughness={0.92} side={2} />
              </mesh>
            ))}
            <mesh
              position={[0.378, 0.78, 0.15]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
              <meshStandardMaterial color="#3a2010" roughness={0.9} />
            </mesh>
            <mesh
              position={[0.378, 0.32, 0.15]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
              <meshStandardMaterial color="#3a2010" roughness={0.9} />
            </mesh>
            {/* Subtle tatami floor warm tone visible inside */}
            <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.2, 1.0]} />
              <meshStandardMaterial
                color="#c8a868"
                emissive="#8a6038"
                emissiveIntensity={0.18}
                roughness={0.85}
                toneMapped={false}
                side={2}
              />
            </mesh>
            {/* Tatami mat grid lines — 6 strip dark divider supaya
                kerasa tatami panels (typical 6-mat arrangement) */}
            {[-0.4, -0.13, 0.13, 0.4].map((z, i) => (
              <mesh key={`tatami-z-${i}`} position={[0, 0.285, z]}>
                <townBoxGeometry args={[1.18, 0.005, 0.012]} />
                <meshStandardMaterial color="#5a3018" roughness={0.92} />
              </mesh>
            ))}
            {[-0.4, 0, 0.4].map((x, i) => (
              <mesh key={`tatami-x-${i}`} position={[x, 0.285, 0]}>
                <townBoxGeometry args={[0.012, 0.005, 0.98]} />
                <meshStandardMaterial color="#5a3018" roughness={0.92} />
              </mesh>
            ))}

            {/* === INTERIOR BOOKS GLIMPSE === visible lewat entrance opening,
                silhouette books di depan lit backdrop */}
            <mesh position={[-0.35, 0.36, 0.18]} rotation={[0, 0.2, 0]}>
              <townBoxGeometry args={[0.18, 0.05, 0.13]} />
              <meshStandardMaterial color="#7a4838" roughness={0.85} />
            </mesh>
            <mesh position={[-0.34, 0.41, 0.2]} rotation={[0, -0.1, 0.05]}>
              <townBoxGeometry args={[0.17, 0.05, 0.12]} />
              <meshStandardMaterial color="#3a5868" roughness={0.85} />
            </mesh>
            <mesh position={[-0.28, 0.48, 0.3]} rotation={[0, 0.6, 0.4]}>
              <townBoxGeometry args={[0.12, 0.18, 0.04]} />
              <meshStandardMaterial color="#7a6028" roughness={0.85} />
            </mesh>
            {/* Tambah book stack di sisi kiri biar interior gak kosong */}
            <mesh position={[-0.3, 0.36, -0.18]} rotation={[0, -0.15, 0]}>
              <townBoxGeometry args={[0.16, 0.05, 0.12]} />
              <meshStandardMaterial color="#5a4838" roughness={0.85} />
            </mesh>
            <mesh position={[-0.31, 0.41, -0.2]} rotation={[0, 0.1, -0.04]}>
              <townBoxGeometry args={[0.15, 0.05, 0.11]} />
              <meshStandardMaterial color="#7a3838" roughness={0.85} />
            </mesh>

            {/* Subtle scar — pojok lower-roof NW slightly weathered.
                "Yang bertahan, bukan yang utuh dari awal" — luka kota
                tetep ditinggal walau udah berdiri lagi. */}
            <mesh position={[-0.85, 1.28, -0.78]}>
              <townBoxGeometry args={[0.16, 0.04, 0.16]} />
              <meshStandardMaterial color="#2a2020" roughness={1} />
            </mesh>
      </>
    ) : null;
    return (
      <group scale={1.6}>
        {/* Visited halo — sepia ring di base saat udah dikunjungi.
            Skip kalau locked atau festivalPrep+ (festival decor ambil
            alih, visited markers jadi noise). */}
        {visited && !isLocked && armeniacaCount < 8000 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
            <ringGeometry args={[1.15, 1.32, 32]} />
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

        {isRestored ? (
          <>
            {/* === JAPANESE PAGODA LIBRARY VARIANT ===
                Dual-tier kawara roof + shoji wall + engawa veranda +
                stone toro lanterns + hanging chochin. Match surrounding
                Japanese-corner aesthetic (torii, jizo, tsukubai, bamboo)
                yang ada di scene purified. Entrance face -X (west). */}

            {/* === BANGUNAN === model Blender (ArsipModel); bangunan JSX lama
                hanya cadangan kalau GLB/teksturnya gagal dimuat. */}
            <ArsipBoundary fallback={legacyBuilding}>
              <Suspense fallback={legacyBuilding}>
                <ArsipModel nightRef={nightRef} />
              </Suspense>
            </ArsipBoundary>
            {/* === PEBBLE BORDER === karesansui pebble strip mengelilingi
                stone platform — kerasa "Japanese garden touch" yang
                ngerawat platform. Spheres kecil scatter di perimeter. */}
            {[
              [1.18, -0.85], [1.18, -0.55], [1.18, -0.25], [1.18, 0.05],
              [1.18, 0.35], [1.18, 0.65], [1.18, 0.95],
              [-1.18, -0.85], [-1.18, -0.55],
              [-1.18, 0.55], [-1.18, 0.85],
              [-0.75, -1.0], [-0.4, -1.0], [-0.05, -1.0],
              [0.3, -1.0], [0.65, -1.0], [1.0, -1.0],
              [-0.75, 1.0], [-0.4, 1.0], [-0.05, 1.0],
              [0.3, 1.0], [0.65, 1.0], [1.0, 1.0],
            ].map(([x, z], i) => (
              <mesh
                key={`pebble-${i}`}
                position={[x, 0.02, z]}
                scale={[0.045 + (i % 3) * 0.012, 0.022, 0.045 + (i % 3) * 0.012]}
              >
                <sphereGeometry args={[1, 6, 5]} />
                <meshStandardMaterial
                  color={i % 4 === 0 ? '#9a8878' : '#7a6858'}
                  roughness={0.95}
                />
              </mesh>
            ))}
            {/* === MOSS PATCHES === di stone platform corner-corner,
                kerasa weathered + nature reclaiming */}
            {[
              [-0.95, 0.08, -0.78], [0.92, 0.08, 0.82],
              [0.88, 0.08, -0.7], [-0.85, 0.08, 0.75],
            ].map(([x, y, z], i) => (
              <mesh key={`moss-${i}`} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.08 + (i % 2) * 0.02, 8]} />
                <meshStandardMaterial
                  color="#5a7838"
                  emissive="#3a5828"
                  emissiveIntensity={0.1}
                  roughness={0.95}
                />
              </mesh>
            ))}

            {/* === FALLEN PETALS on engawa === Pink/peach soft disc tipis
                scattered di wood deck — kerasa "kelopak jatuh dari pohon
                terdekat," matching ApricotPetals di scene purified. */}
            {[
              [-0.7, -0.45, 0.08], [-0.42, -0.32, -0.05],
              [0.18, -0.4, 0.12], [0.55, -0.5, -0.18],
              [0.85, -0.2, 0.3], [-0.85, 0.25, 0.0],
              [0.45, 0.35, -0.08], [-0.3, 0.5, 0.18],
              [0.7, 0.55, 0.05], [0.15, 0.65, -0.12],
            ].map(([x, z, rot], i) => (
              <mesh
                key={`petal-${i}`}
                position={[x, 0.236, z]}
                rotation={[-Math.PI / 2, 0, rot]}
              >
                <circleGeometry args={[0.022 + (i % 3) * 0.005, 6]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#f4c8c8' : '#f8d4b8'}
                  roughness={0.85}
                  side={2}
                />
              </mesh>
            ))}

            {/* === BAMBOO BROOM === Leaning against engawa corner —
                kerasa "ada yang ngerawat tempat ini." */}
            {/* Handle bamboo pole */}
            <mesh
              position={[0.78, 0.5, 0.78]}
              rotation={[0.2, 0, 0.35]}
            >
              <townCylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
              <meshStandardMaterial color="#a08838" roughness={0.85} />
            </mesh>
            {/* Bristle bundle */}
            <mesh
              position={[0.92, 0.24, 0.85]}
              rotation={[0.2, 0, 0.35]}
            >
              <coneGeometry args={[0.05, 0.16, 8]} />
              <meshStandardMaterial color="#6a4828" roughness={0.95} />
            </mesh>
            {/* Bristle bind rope tipis */}
            <mesh
              position={[0.89, 0.3, 0.83]}
              rotation={[0.2, 0, 0.35]}
            >
              <torusGeometry args={[0.025, 0.005, 4, 8]} />
              <meshStandardMaterial color="#3a2010" roughness={0.9} />
            </mesh>

            {/* === STONE VASE IKEBANA === di corner engawa, vase batu
                tinggi dgn ranting bunga tipis (ikebana minimalist). */}
            <mesh position={[-0.82, 0.34, 0.7]}>
              <townCylinderGeometry args={[0.05, 0.06, 0.18, 8]} />
              <meshStandardMaterial color="#6a5848" roughness={0.92} />
            </mesh>
            {/* Vase rim band */}
            <mesh position={[-0.82, 0.43, 0.7]}>
              <townCylinderGeometry args={[0.055, 0.05, 0.018, 8]} />
              <meshStandardMaterial color="#4a3828" roughness={0.92} />
            </mesh>
            {/* 2 ranting kayu tinggi vertikal sedikit tilted */}
            <mesh
              position={[-0.81, 0.55, 0.7]}
              rotation={[0, 0, 0.12]}
            >
              <townCylinderGeometry args={[0.005, 0.005, 0.22, 5]} />
              <meshStandardMaterial color="#3a2010" roughness={0.95} />
            </mesh>
            <mesh
              position={[-0.83, 0.56, 0.7]}
              rotation={[0, 0, -0.18]}
            >
              <townCylinderGeometry args={[0.005, 0.005, 0.26, 5]} />
              <meshStandardMaterial color="#3a2010" roughness={0.95} />
            </mesh>
            {/* 3 small flower head di ujung ranting (sakura pink) */}
            <mesh position={[-0.79, 0.66, 0.7]}>
              <sphereGeometry args={[0.022, 6, 5]} />
              <meshStandardMaterial color="#f4a8c0" roughness={0.85} />
            </mesh>
            <mesh position={[-0.84, 0.69, 0.71]}>
              <sphereGeometry args={[0.02, 6, 5]} />
              <meshStandardMaterial color="#f4a8c0" roughness={0.85} />
            </mesh>
            <mesh position={[-0.82, 0.62, 0.69]}>
              <sphereGeometry args={[0.018, 6, 5]} />
              <meshStandardMaterial color="#f8c0d0" roughness={0.85} />
            </mesh>

            {/* === TOBI-ISHI STEPPING STONES === Stone path extending
                -X dari genkan stairs ke scene ground. 5 batu pijak
                irregularly spaced, kerasa "approach path" tradisional. */}
            {[
              { x: -1.55, z: -0.08, r: 0.09 },
              { x: -1.78, z: 0.06, r: 0.08 },
              { x: -2.0, z: -0.04, r: 0.085 },
              { x: -2.22, z: 0.08, r: 0.075 },
              { x: -2.42, z: -0.02, r: 0.09 },
            ].map((s, i) => (
              <mesh key={`tobi-${i}`} position={[s.x, 0.012, s.z]}>
                <townCylinderGeometry args={[s.r, s.r, 0.025, 8]} />
                <meshStandardMaterial color="#6a5848" roughness={0.95} />
              </mesh>
            ))}
            {/* Moss patches around tobi-ishi stones */}
            {[
              [-1.66, -0.05], [-1.9, 0.15], [-2.1, -0.08], [-2.3, 0.04],
            ].map(([x, z], i) => (
              <mesh
                key={`tobi-moss-${i}`}
                position={[x, 0.015, z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <circleGeometry args={[0.06, 6]} />
                <meshStandardMaterial
                  color="#5a7838"
                  emissive="#3a5828"
                  emissiveIntensity={0.08}
                  roughness={0.95}
                />
              </mesh>
            ))}

            {/* === KOMA-INU GUARDIAN LIONS === Sepasang singa-anjing batu
                mengapit jalan setapak tobi-ishi, menghadap -X (pengunjung).
                Kiri agyō (mulut terbuka, kaki di atas bola), kanan ungyō
                (mulut tertutup, bertanduk), keduanya sedikit menoleh ke
                jalan. Patung + umpak dari kit/komainuKit.js; dulu kotak,
                batang dan bola bertumpuk. */}
            {[-0.45, 0.45].map((z, i) => (
              <mesh
                key={`komainu-${i}`}
                position={[-1.55, 0, z]}
                geometry={komainuGeometry(i === 0 ? 'a' : 'un')}
              >
                <meshStandardMaterial vertexColors roughness={0.94} />
              </mesh>
            ))}

            {/* === KARESANSUI DRY GARDEN === Sand bed kecil di sisi +Z
                pelataran (luar engawa), 3 accent rock dgn raked sand
                pattern (concentric ring lines). Zen accent matching aula
                Japanese aesthetic. */}
            {/* Sand bed plane */}
            <mesh position={[0.3, 0.005, 1.3]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.5, 0.55]} />
              <meshStandardMaterial color="#d8c8a8" roughness={0.95} />
            </mesh>
            {/* 3 accent rocks — irregular sphere/box */}
            <mesh position={[-0.05, 0.06, 1.32]} scale={[0.12, 0.08, 0.1]}>
              <sphereGeometry args={[1, 6, 5]} />
              <meshStandardMaterial color="#5a4838" roughness={0.95} />
            </mesh>
            <mesh position={[0.35, 0.05, 1.42]} scale={[0.08, 0.06, 0.07]}>
              <sphereGeometry args={[1, 6, 5]} />
              <meshStandardMaterial color="#6a5848" roughness={0.95} />
            </mesh>
            <mesh position={[0.7, 0.06, 1.25]} scale={[0.1, 0.07, 0.09]}>
              <sphereGeometry args={[1, 6, 5]} />
              <meshStandardMaterial color="#5a4838" roughness={0.95} />
            </mesh>
            {/* Raked sand concentric ring around biggest rock — 3 rings */}
            {[0.18, 0.26, 0.34].map((r, i) => (
              <mesh
                key={`rake-${i}`}
                position={[-0.05, 0.011, 1.32]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[r, r + 0.012, 24]} />
                <meshStandardMaterial color="#b8a888" roughness={0.95} />
              </mesh>
            ))}
            {/* Straight rake lines extending dari kanan rock — 4 parallel */}
            {[1.16, 1.22, 1.28, 1.34].map((z, i) => (
              <mesh
                key={`rake-line-${i}`}
                position={[0.95, 0.011, z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[0.35, 0.012]} />
                <meshStandardMaterial color="#b8a888" roughness={0.95} />
              </mesh>
            ))}

            {/* === YUKIMI-DORO snow lantern === Mushroom-style stone
                lantern (squat tripod base) di corner -Z karesansui edge.
                Variant beda dari toro tinggi flanking entrance. */}
            <mesh position={[0.6, 0.04, 1.0]} rotation={[0, 0.3, 0]}>
              {/* 3-leg tripod base via box geometry tilt */}
              <townCylinderGeometry args={[0.04, 0.05, 0.06, 3]} />
              <meshStandardMaterial color="#7a6858" roughness={0.95} />
            </mesh>
            {/* Mid pillar pendek */}
            <mesh position={[0.6, 0.13, 1.0]}>
              <townCylinderGeometry args={[0.035, 0.04, 0.1, 6]} />
              <meshStandardMaterial color="#8a7868" roughness={0.92} />
            </mesh>
            {/* Light chamber hexagonal */}
            <mesh position={[0.6, 0.21, 1.0]}>
              <townCylinderGeometry args={[0.08, 0.07, 0.08, 6]} />
              <meshStandardMaterial color="#8a7868" roughness={0.92} />
            </mesh>
            {/* Inner emissive glow */}
            <mesh position={[0.6, 0.21, 0.93]} rotation={[0, 0.3, 0]}>
              <planeGeometry args={[0.055, 0.055]} />
              <meshStandardMaterial
                color="#f4b478"
                emissive="#e89858"
                emissiveIntensity={0.7}
                toneMapped={false}
              />
            </mesh>
            {/* Mushroom cap roof — wide flat disc */}
            <mesh position={[0.6, 0.27, 1.0]}>
              <townCylinderGeometry args={[0.12, 0.085, 0.03, 8]} />
              <meshStandardMaterial color="#6a5848" roughness={0.95} />
            </mesh>
            {/* Top knob */}
            <mesh position={[0.6, 0.3, 1.0]}>
              <sphereGeometry args={[0.018, 6, 5]} />
              <meshStandardMaterial color="#5a4838" roughness={0.92} />
            </mesh>

            {/* === BAMBOO GROVE BACKDROP === Cluster bambu tinggi di
                belakang building (z=+1.6+), kerasa "ada kebun bambu di
                belakang" matching BambooCluster di scene. */}
            {[
              { x: -0.3, z: 1.65, h: 1.8 },
              { x: -0.1, z: 1.75, h: 1.95 },
              { x: 0.15, z: 1.68, h: 2.1 },
              { x: 0.35, z: 1.78, h: 1.85 },
              { x: 0.55, z: 1.62, h: 2.0 },
              { x: 0.0, z: 1.85, h: 1.7 },
              { x: -0.45, z: 1.78, h: 1.9 },
            ].map((b, i) => (
              <React.Fragment key={`bamboo-${i}`}>
                {/* Stalk vertikal */}
                <mesh position={[b.x, b.h / 2, b.z]}>
                  <townCylinderGeometry args={[0.035, 0.045, b.h, 6]} />
                  <meshStandardMaterial color="#7a9858" roughness={0.85} />
                </mesh>
                {/* Joint rings dark di stalk (4 ring evenly spaced) */}
                {[0.3, 0.6, 0.9, 1.2, 1.5].map((y, j) =>
                  y < b.h ? (
                    <mesh
                      key={`bamboo-r${j}`}
                      position={[b.x, y, b.z]}
                      rotation={[Math.PI / 2, 0, 0]}
                    >
                      <torusGeometry args={[0.045, 0.005, 4, 8]} />
                      <meshStandardMaterial color="#3a4828" roughness={0.9} />
                    </mesh>
                  ) : null,
                )}
                {/* Top leaf cluster */}
                <mesh position={[b.x, b.h, b.z]}>
                  <sphereGeometry args={[0.16, 6, 5]} />
                  <meshStandardMaterial color="#5a7838" roughness={0.85} />
                </mesh>
                <mesh position={[b.x + 0.08, b.h - 0.08, b.z]}>
                  <sphereGeometry args={[0.1, 5, 4]} />
                  <meshStandardMaterial color="#6a8848" roughness={0.85} />
                </mesh>
              </React.Fragment>
            ))}

            {/* === STONE TORO LANTERN flanking entrance steps === Lentera
                batu kasuga dari kit (sama dengan lentera jalan; dulu kotak,
                silinder, kubus dan limas bertumpuk). Skala 0,58 di dalam
                grup Arsip (x1,6): tinggi +-1,1 di dunia, berdiri di tanah,
                satu sisi segi enam menghadap jalan setapak. */}
            {[-0.9, 0.9].map((z, i) => (
              <group
                key={`toro-${i}`}
                position={[-1.55, 0, z]}
                rotation={[0, Math.PI / 6, 0]}
                scale={0.58}
              >
                <mesh geometry={stoneLanternGeometries().stone}>
                  <meshStandardMaterial color="#a39279" roughness={0.95} />
                </mesh>
                <mesh geometry={stoneLanternGeometries().roof}>
                  <meshStandardMaterial color="#7d6c55" roughness={0.95} />
                </mesh>
                <mesh geometry={stoneLanternGeometries().glow}>
                  <meshStandardMaterial
                    color="#f8c898"
                    emissive="#f4a060"
                    emissiveIntensity={0.85}
                    roughness={0.6}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}

            {/* === BONSAI SHRUBS flanking inner entrance steps === Small
                potted pruned shrubs di kanan-kiri stairs depan toro,
                kerasa "ada yang ngerawat taman." */}
            {[-0.7, 0.7].map((z, i) => (
              <React.Fragment key={`bonsai-${i}`}>
                {/* Pot terakota kecil */}
                <mesh position={[-1.18, 0.1, z]}>
                  <townCylinderGeometry args={[0.08, 0.065, 0.13, 10]} />
                  <meshStandardMaterial color="#a85838" roughness={0.9} />
                </mesh>
                {/* Pot rim */}
                <mesh position={[-1.18, 0.17, z]}>
                  <townCylinderGeometry args={[0.085, 0.08, 0.018, 10]} />
                  <meshStandardMaterial color="#8a4030" roughness={0.9} />
                </mesh>
                {/* Trunk pendek bonsai */}
                <mesh position={[-1.18, 0.22, z]}>
                  <townCylinderGeometry args={[0.018, 0.022, 0.08, 6]} />
                  <meshStandardMaterial color="#3a2010" roughness={0.95} />
                </mesh>
                {/* 3 leafy cluster spread (bonsai canopy) */}
                <mesh position={[-1.18, 0.3, z]}>
                  <sphereGeometry args={[0.07, 8, 6]} />
                  <meshStandardMaterial color="#5a7838" roughness={0.85} />
                </mesh>
                <mesh position={[-1.15, 0.32, z + 0.03]}>
                  <sphereGeometry args={[0.045, 6, 5]} />
                  <meshStandardMaterial color="#6a8848" roughness={0.85} />
                </mesh>
                <mesh position={[-1.21, 0.31, z - 0.02]}>
                  <sphereGeometry args={[0.04, 6, 5]} />
                  <meshStandardMaterial color="#5a7838" roughness={0.85} />
                </mesh>
              </React.Fragment>
            ))}

            {/* === WISTERIA VINE on back-right corner hashira === Trailing
                purple-pink vine creeping naik di kolom belakang kanan,
                kerasa "alam kembali" tanpa intrude bangunan. */}
            {[0.28, 0.42, 0.56, 0.7, 0.84, 0.98].map((y, i) => (
              <React.Fragment key={`wist-${i}`}>
                {/* Leafy cluster di sepanjang kolom */}
                <mesh position={[0.74 - i * 0.005, y, 0.64 + (i % 2) * 0.015]}>
                  <sphereGeometry args={[0.04 + (i % 3) * 0.008, 6, 5]} />
                  <meshStandardMaterial color="#5a7838" roughness={0.85} />
                </mesh>
                {/* Hanging flower cluster (wisteria racemes) */}
                {i % 2 === 0 && (
                  <mesh position={[0.78, y - 0.06, 0.66]}>
                    <coneGeometry args={[0.018, 0.08, 5]} />
                    <meshStandardMaterial
                      color="#b890c8"
                      emissive="#7a5898"
                      emissiveIntensity={0.18}
                      roughness={0.85}
                      toneMapped={false}
                    />
                  </mesh>
                )}
              </React.Fragment>
            ))}

            {/* === EMA VOTIVE PLAQUES === 4 wooden plaque kecil hanging
                dari rope strung antar 2 baluster di sisi kanan engawa.
                Pentagonal pentagonal shape (atas runcing) tradisional ema. */}
            {/* Rope spanning */}
            <mesh
              position={[0.95, 0.4, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <townCylinderGeometry args={[0.005, 0.005, 0.7, 4]} />
              <meshStandardMaterial color="#3a2010" roughness={0.95} />
            </mesh>
            {[-0.25, -0.08, 0.08, 0.25].map((z, i) => (
              <React.Fragment key={`ema-${i}`}>
                {/* Cord pendek */}
                <mesh position={[0.95, 0.35, z]}>
                  <townBoxGeometry args={[0.003, 0.05, 0.003]} />
                  <meshStandardMaterial color="#3a2010" roughness={0.95} />
                </mesh>
                {/* Plaque body — pentagonal approximation via box */}
                <mesh position={[0.95, 0.28, z]}>
                  <townBoxGeometry args={[0.005, 0.08, 0.07]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#e8c890' : '#d8b078'}
                    roughness={0.88}
                  />
                </mesh>
                {/* Top peak segitiga (pentagon top) */}
                <mesh
                  position={[0.95, 0.33, z]}
                  rotation={[Math.PI / 4, 0, 0]}
                >
                  <townBoxGeometry args={[0.006, 0.025, 0.025]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#e8c890' : '#d8b078'}
                    roughness={0.88}
                  />
                </mesh>
              </React.Fragment>
            ))}


          </>
        ) : (
          <>
            {/* === RUIN VARIANT (drought + locked) ===
                Damaged Japanese pagoda — palette diperterang supaya
                visible di drought scene yg muram, plus heavy pollution
                markers (smoke wisp, oil stain, mud puddle, withered vine,
                crow silhouette, more scattered debris). */}

            {/* === CRACKED GROUND PATCHES around base ===
                Concentric outward dari platform — kerasa "tanah pecah
                karena impact runtuhan struktur," localized di vicinity
                Perpustakaan (bukan scene-wide). */}
            {[
              { pos: [-1.6, 0.012, -0.95], r: 0.22, rot: 0.4 },
              { pos: [1.45, 0.012, 1.1], r: 0.18, rot: -0.3 },
              { pos: [-1.8, 0.012, 0.85], r: 0.2, rot: 0.6 },
              { pos: [1.6, 0.012, -0.7], r: 0.16, rot: -0.5 },
              { pos: [0.3, 0.012, 1.55], r: 0.14, rot: 0.2 },
              { pos: [-0.6, 0.012, -1.25], r: 0.2, rot: -0.4 },
            ].map((c, i) => (
              <React.Fragment key={`crack-ground-${i}`}>
                <mesh position={c.pos} rotation={[-Math.PI / 2, 0, c.rot]}>
                  <circleGeometry args={[c.r, 8]} />
                  <meshStandardMaterial color="#2a1810" roughness={1} />
                </mesh>
                {/* Linear crack line radiating outward */}
                <mesh
                  position={[
                    c.pos[0] + Math.cos(c.rot) * 0.15,
                    c.pos[1] + 0.001,
                    c.pos[2] + Math.sin(c.rot) * 0.15,
                  ]}
                  rotation={[-Math.PI / 2, 0, c.rot]}
                >
                  <planeGeometry args={[0.4, 0.012]} />
                  <meshStandardMaterial color="#1a0e08" roughness={1} />
                </mesh>
              </React.Fragment>
            ))}

            {/* === ISHIDAN STONE PLATFORM (cracked) === */}
            <mesh position={[0, 0.04, 0]}>
              <townBoxGeometry args={[2.0, 0.08, 1.7]} />
              <meshStandardMaterial
                color="#7a6448"
                roughness={0.95}
                transparent
                opacity={baseOpacity}
              />
            </mesh>
            {/* Crack line tipis di stone platform (NW corner) */}
            <mesh position={[-0.6, 0.085, -0.5]} rotation={[-Math.PI / 2, 0, 0.6]}>
              <planeGeometry args={[0.5, 0.012]} />
              <meshStandardMaterial color="#3a2010" />
            </mesh>
            {/* Crack line ke-2 (SE corner) — kerasa weathering merata */}
            <mesh position={[0.55, 0.085, 0.45]} rotation={[-Math.PI / 2, 0, -0.4]}>
              <planeGeometry args={[0.6, 0.014]} />
              <meshStandardMaterial color="#3a2010" />
            </mesh>
            {/* Tier 2 partial (chunked broken di corner -X) */}
            <mesh position={[0.15, 0.12, 0]}>
              <townBoxGeometry args={[1.6, 0.08, 1.5]} />
              <meshStandardMaterial
                color="#8a7460"
                roughness={0.95}
                transparent
                opacity={baseOpacity}
              />
            </mesh>
            {/* Dirt smear streaks di tier 2 atas (run-off discoloration) */}
            {[
              [-0.4, 0.16, 0.7], [0.3, 0.16, 0.65], [-0.6, 0.16, -0.6],
            ].map(([x, y, z], i) => (
              <mesh
                key={`smear-${i}`}
                position={[x, y, z]}
                rotation={[-Math.PI / 2, 0, i * 0.3]}
              >
                <planeGeometry args={[0.18, 0.08]} />
                <meshStandardMaterial color="#4a3828" roughness={0.95} />
              </mesh>
            ))}
            {/* Chunks of broken stone fallen di -X edge */}
            {[
              [-1.0, 0.05, -0.4], [-1.05, 0.04, 0.2], [-0.9, 0.04, -0.6],
            ].map(([x, y, z], i) => (
              <mesh key={`chunk-${i}`} position={[x, y, z]} rotation={[0.2, i * 0.5, 0.1]}>
                <townBoxGeometry args={[0.16, 0.08, 0.14]} />
                <meshStandardMaterial color="#8a7460" roughness={0.95} />
              </mesh>
            ))}

            {/* === ENGAWA DECK (splintered, missing planks) === */}
            <mesh position={[0.1, 0.21, 0]}>
              <townBoxGeometry args={[1.5, 0.04, 1.5]} />
              <meshStandardMaterial
                color="#6a4828"
                roughness={0.92}
                transparent
                opacity={baseOpacity}
              />
            </mesh>
            {/* Missing plank gaps — dark voids visible */}
            {[
              { x: 0.5, z: -0.45, w: 0.4, d: 0.18 },
              { x: -0.2, z: 0.5, w: 0.3, d: 0.22 },
            ].map((g, i) => (
              <mesh key={`gap-${i}`} position={[g.x, 0.235, g.z]}>
                <townBoxGeometry args={[g.w, 0.005, g.d]} />
                <meshStandardMaterial color="#3a2010" />
              </mesh>
            ))}
            {/* Splinter shards (rebar tipis miring) */}
            <mesh position={[0.55, 0.27, -0.5]} rotation={[0, 0.4, 0.6]}>
              <townBoxGeometry args={[0.12, 0.018, 0.015]} />
              <meshStandardMaterial color="#5a3820" roughness={0.95} />
            </mesh>
            <mesh position={[-0.2, 0.26, 0.6]} rotation={[0, -0.3, -0.4]}>
              <townBoxGeometry args={[0.1, 0.015, 0.015]} />
              <meshStandardMaterial color="#5a3820" roughness={0.95} />
            </mesh>
            {/* Dust drift accumulation di sudut engawa (corner buildup) */}
            <mesh
              position={[0.65, 0.243, 0.65]}
              rotation={[-Math.PI / 2, 0, 0.5]}
            >
              <circleGeometry args={[0.12, 8]} />
              <meshStandardMaterial color="#b8a080" roughness={0.95} />
            </mesh>
            <mesh
              position={[-0.7, 0.243, -0.65]}
              rotation={[-Math.PI / 2, 0, -0.3]}
            >
              <circleGeometry args={[0.1, 8]} />
              <meshStandardMaterial color="#a8907a" roughness={0.95} />
            </mesh>

            {/* === HASHIRA POSTS (some leaning, some patah) === */}
            {/* 3 dari 4 corner hashira masih berdiri (weathered) */}
            {[
              { pos: [0.7, 0.66, -0.6], rot: 0 },
              { pos: [0.7, 0.66, 0.6], rot: 0 },
              { pos: [-0.7, 0.58, 0.6], rot: 0.18 },
            ].map((c, i) => (
              <mesh key={`hash-r${i}`} position={c.pos} rotation={[0, 0, c.rot]}>
                <townBoxGeometry args={[0.085, 0.86, 0.085]} />
                <meshStandardMaterial
                  color="#6a4828"
                  roughness={0.95}
                  transparent
                  opacity={baseOpacity}
                />
              </mesh>
            ))}
            {/* Corner -X-Z hashira patah pendek (stub) */}
            <mesh position={[-0.7, 0.32, -0.6]}>
              <townBoxGeometry args={[0.085, 0.4, 0.085]} />
              <meshStandardMaterial
                color="#5a3820"
                roughness={0.95}
                transparent
                opacity={baseOpacity}
              />
            </mesh>
            {/* Hashira fragmen yg patah rebahan di ground */}
            <mesh
              position={[-1.1, 0.06, -0.4]}
              rotation={[0, 0.5, Math.PI / 2]}
            >
              <townBoxGeometry args={[0.085, 0.5, 0.085]} />
              <meshStandardMaterial color="#6a4828" roughness={0.95} />
            </mesh>

            {/* === WITHERED VINE === dead brown vine drooping dari corner
                hashira yg leaning, kerasa "alam nyerah duluan." */}
            {[0.4, 0.55, 0.7, 0.82].map((y, i) => (
              <mesh
                key={`dead-vine-${i}`}
                position={[-0.66, y, 0.62 + (i % 2) * 0.02]}
              >
                <sphereGeometry args={[0.035 + (i % 2) * 0.008, 5, 4]} />
                <meshStandardMaterial color="#7a5828" roughness={0.95} />
              </mesh>
            ))}

            {/* === SHOJI WALLS (empty kumiko frames, paper hilang) === */}
            {/* Right side wall frame (x=0.7) — frame remaining, no paper */}
            {[-0.36, 0, 0.36].map((z, i) => (
              <mesh
                key={`fr-rv${i}`}
                position={[0.7, 0.66, z]}
              >
                <townBoxGeometry args={[0.04, 0.85, 0.025]} />
                <meshStandardMaterial
                  color="#5a3820"
                  roughness={0.95}
                  transparent
                  opacity={baseOpacity}
                />
              </mesh>
            ))}
            {[0.4, 0.85].map((y, i) => (
              <mesh
                key={`fr-rh${i}`}
                position={[0.7, y, 0]}
              >
                <townBoxGeometry args={[0.04, 0.025, 1.2]} />
                <meshStandardMaterial
                  color="#5a3820"
                  roughness={0.95}
                  transparent
                  opacity={baseOpacity}
                />
              </mesh>
            ))}
            {/* Back wall (z=+0.6) — partial intact, kanan robek */}
            {[-0.45, 0].map((x, i) => (
              <mesh
                key={`fr-bv${i}`}
                position={[x, 0.66, 0.6]}
              >
                <townBoxGeometry args={[0.025, 0.85, 0.04]} />
                <meshStandardMaterial
                  color="#5a3820"
                  roughness={0.95}
                  transparent
                  opacity={baseOpacity}
                />
              </mesh>
            ))}
            <mesh position={[-0.3, 0.4, 0.6]}>
              <townBoxGeometry args={[0.65, 0.025, 0.04]} />
              <meshStandardMaterial
                color="#5a3820"
                roughness={0.95}
                transparent
                opacity={baseOpacity}
              />
            </mesh>
            {/* Torn paper shred hanging dari frame (small plane) */}
            <mesh position={[0.45, 0.66, 0.62]} rotation={[0, 0, -0.3]}>
              <planeGeometry args={[0.12, 0.32]} />
              <meshStandardMaterial
                color="#c8b890"
                roughness={0.95}
                side={2}
                transparent
                opacity={baseOpacity * 0.7}
              />
            </mesh>
            {/* Tambahan torn paper shred ke-2 hanging dari side wall */}
            <mesh position={[0.71, 0.5, -0.2]} rotation={[0, Math.PI / 2, 0.4]}>
              <planeGeometry args={[0.1, 0.2]} />
              <meshStandardMaterial
                color="#b8a880"
                roughness={0.95}
                side={2}
                transparent
                opacity={baseOpacity * 0.6}
              />
            </mesh>

            {/* Doorway lintel patah (lintel tinggal stub) — skip kalau locked */}
            {!isLocked && (
              <>
                {/* Stub lintel piece */}
                <mesh position={[-0.7, 1.0, 0.25]} rotation={[0, 0, -0.15]}>
                  <townBoxGeometry args={[0.06, 0.06, 0.7]} />
                  <meshStandardMaterial color="#5a3820" roughness={0.95} />
                </mesh>
                {/* Plaque patah — fall ke ground depan */}
                <mesh
                  position={[-0.9, 0.04, -0.2]}
                  rotation={[Math.PI / 2, 0, 0.3]}
                >
                  <townBoxGeometry args={[0.18, 0.025, 0.42]} />
                  <meshStandardMaterial color="#6a4828" roughness={0.95} />
                </mesh>
                {/* Books scattered di doma threshold + ground */}
                <mesh position={[-0.5, 0.26, 0.18]} rotation={[0, 0.2, 0]}>
                  <townBoxGeometry args={[0.16, 0.04, 0.12]} />
                  <meshStandardMaterial color="#8a4838" roughness={0.92} />
                </mesh>
                <mesh
                  position={[-0.95, 0.04, 0.35]}
                  rotation={[0, 0.6, 0.05]}
                >
                  <townBoxGeometry args={[0.15, 0.035, 0.11]} />
                  <meshStandardMaterial color="#5a5878" roughness={0.92} />
                </mesh>
                <mesh
                  position={[-1.05, 0.04, -0.05]}
                  rotation={[0, -0.3, 0.1]}
                >
                  <townBoxGeometry args={[0.12, 0.18, 0.04]} />
                  <meshStandardMaterial color="#8a7048" roughness={0.92} />
                </mesh>
                {/* Ash scorch patch di tanah depan entrance */}
                <mesh position={[-1.0, 0.011, 0.0]} rotation={[-Math.PI / 2, 0, 0.3]}>
                  <circleGeometry args={[0.22, 10]} />
                  <meshStandardMaterial color="#3a2010" roughness={1} />
                </mesh>
                {/* Tambahan paper trash flying-ish (scrolls torn) */}
                <mesh
                  position={[-1.15, 0.025, -0.42]}
                  rotation={[-Math.PI / 2, 0, 0.4]}
                >
                  <planeGeometry args={[0.18, 0.05]} />
                  <meshStandardMaterial
                    color="#c8b890"
                    roughness={0.95}
                    side={2}
                  />
                </mesh>
                <mesh
                  position={[-0.85, 0.025, 0.7]}
                  rotation={[-Math.PI / 2, 0, -0.3]}
                >
                  <planeGeometry args={[0.14, 0.04]} />
                  <meshStandardMaterial
                    color="#b8a880"
                    roughness={0.95}
                    side={2}
                  />
                </mesh>
              </>
            )}

            {/* Lock cube depan doorway (kalau locked) */}
            {isLocked && (
              <mesh position={[-0.5, 0.45, 0]}>
                <townBoxGeometry args={[0.18, 0.18, 0.1]} />
                <meshStandardMaterial color="#8a8070" roughness={1} />
              </mesh>
            )}

            {/* Side window — dark/dead (gak ada glow tatami) */}
            <mesh position={[0.7, 0.6, 0]}>
              <townBoxGeometry args={[0.025, 0.42, 0.42]} />
              <meshStandardMaterial
                color="#4a2818"
                roughness={0.85}
                transparent
                opacity={baseOpacity}
              />
            </mesh>

            {/* === COLLAPSED LOWER ROOF === Setengah runtuh: sisi +Z masih
                ada tilted, sisi -Z runtuh hilang */}
            {/* Roof slab partial — miring jatuh ke kanan-belakang */}
            <mesh position={[0.3, 1.1, 0.2]} rotation={[-0.18, 0, -0.12]}>
              <townBoxGeometry args={[1.5, 0.07, 1.4]} />
              <meshStandardMaterial
                color="#6a6070"
                roughness={0.95}
                transparent
                opacity={baseOpacity}
              />
            </mesh>
            {/* Few kawara tile rows yg masih nempel */}
            {[-0.3, 0, 0.3].map((z, i) => (
              <mesh
                key={`tile-r${i}`}
                position={[0.3, 1.14, z + 0.2]}
                rotation={[-0.18, 0, -0.12]}
              >
                <townBoxGeometry args={[1.45, 0.018, 0.08]} />
                <meshStandardMaterial color="#7a7080" roughness={0.95} />
              </mesh>
            ))}
            {/* Exposed taruki rafters protruding (broken roof structure visible) */}
            {[-0.4, -0.1, 0.2, 0.5].map((z, i) => (
              <mesh
                key={`rafter-${i}`}
                position={[-0.55, 1.0, z]}
                rotation={[0.3 + i * 0.05, 0, -0.4]}
              >
                <townBoxGeometry args={[0.6, 0.045, 0.045]} />
                <meshStandardMaterial color="#5a3820" roughness={0.95} />
              </mesh>
            ))}
            {/* Scattered kawara tile shards di ground */}
            {[
              [-1.15, 0.04, 0.6], [-0.85, 0.03, 1.05],
              [0.5, 0.03, -1.1], [1.2, 0.04, 0.3],
              [-0.55, 0.03, 1.15], [1.0, 0.03, -0.95],
            ].map(([x, y, z], i) => (
              <mesh
                key={`shard-${i}`}
                position={[x, y, z]}
                rotation={[0.1, i * 0.5, 0.05]}
              >
                <townBoxGeometry args={[0.1, 0.025, 0.08]} />
                <meshStandardMaterial color="#7a7080" roughness={0.95} />
              </mesh>
            ))}

            {/* === SMOKE WISPS rising dari collapsed roof === Decorative
                tar smoke remaining post-disaster, kerasa "kebakaran udah
                lewat tapi belum hilang." */}
            <mesh position={[-0.4, 1.5, 0]}>
              <planeGeometry args={[0.5, 0.8]} />
              <meshBasicMaterial
                color="#5a4838"
                transparent
                opacity={0.35}
                depthWrite={false}
                side={2}
              />
            </mesh>
            <mesh position={[-0.3, 1.85, 0.1]}>
              <planeGeometry args={[0.42, 0.65]} />
              <meshBasicMaterial
                color="#6a5848"
                transparent
                opacity={0.25}
                depthWrite={false}
                side={2}
              />
            </mesh>
            <mesh position={[-0.15, 2.15, -0.05]}>
              <planeGeometry args={[0.36, 0.55]} />
              <meshBasicMaterial
                color="#7a6858"
                transparent
                opacity={0.18}
                depthWrite={false}
                side={2}
              />
            </mesh>

            {/* === FALLEN SŌRIN === Pinnacle patah jatuh terbaring */}
            <mesh
              position={[-1.2, 0.06, 0.6]}
              rotation={[0, 0.4, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.018, 0.022, 0.36, 6]} />
              <meshStandardMaterial color="#8a5828" roughness={0.85} />
            </mesh>
            {/* Hoju jewel tergeletak (no longer glowing emissive kuat) */}
            <mesh position={[-1.4, 0.04, 0.55]}>
              <sphereGeometry args={[0.04, 8, 6]} />
              <meshStandardMaterial color="#8a7038" roughness={0.85} />
            </mesh>
            {/* Lotus base fukubachi patah */}
            <mesh
              position={[-1.0, 0.05, 0.75]}
              rotation={[Math.PI / 2, 0, 0.3]}
            >
              <townCylinderGeometry args={[0.075, 0.095, 0.04, 8]} />
              <meshStandardMaterial color="#6a4828" roughness={0.95} />
            </mesh>

            {/* === TOPPLED TORO LANTERN === Stone lantern jatuh terbaring */}
            <mesh position={[-1.55, 0.04, 0.85]} rotation={[Math.PI / 2, 0, 0.2]}>
              <townCylinderGeometry args={[0.05, 0.06, 0.22, 6]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            <mesh position={[-1.75, 0.05, 0.92]}>
              <townBoxGeometry args={[0.13, 0.1, 0.13]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            {/* Other toro masih berdiri intact (mirror agyō/ungyō ada satu yg ditegakkan) */}
            <mesh position={[-1.55, 0.2, -0.9]}>
              <townBoxGeometry args={[0.18, 0.08, 0.18]} />
              <meshStandardMaterial color="#7a6448" roughness={0.95} />
            </mesh>
            <mesh position={[-1.55, 0.35, -0.9]}>
              <townCylinderGeometry args={[0.05, 0.06, 0.22, 6]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            <mesh position={[-1.55, 0.51, -0.9]}>
              <townBoxGeometry args={[0.13, 0.13, 0.13]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            <mesh position={[-1.55, 0.61, -0.9]}>
              <coneGeometry args={[0.1, 0.07, 4]} />
              <meshStandardMaterial color="#7a6448" roughness={0.95} />
            </mesh>

            {/* === BROKEN KOMA-INU === 1 utuh, 1 kepala hilang */}
            {/* Lion kiri intact (sitting weathered) */}
            <mesh position={[-1.55, 0.06, -0.45]}>
              <townBoxGeometry args={[0.14, 0.12, 0.16]} />
              <meshStandardMaterial color="#7a6448" roughness={0.95} />
            </mesh>
            <mesh position={[-1.55, 0.21, -0.45]}>
              <townBoxGeometry args={[0.085, 0.13, 0.1]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            <mesh position={[-1.6, 0.3, -0.45]}>
              <sphereGeometry args={[0.05, 8, 6]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            {/* Lion kanan — kepala lepas terbaring di samping */}
            <mesh position={[-1.55, 0.06, 0.45]}>
              <townBoxGeometry args={[0.14, 0.12, 0.16]} />
              <meshStandardMaterial color="#7a6448" roughness={0.95} />
            </mesh>
            <mesh position={[-1.55, 0.21, 0.45]}>
              <townBoxGeometry args={[0.085, 0.13, 0.1]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>
            {/* Detached head di ground sebelahnya */}
            <mesh position={[-1.7, 0.05, 0.6]} rotation={[0.3, 0.5, 0.2]}>
              <sphereGeometry args={[0.05, 8, 6]} />
              <meshStandardMaterial color="#8a7460" roughness={0.95} />
            </mesh>

            {/* === DISTURBED KARESANSUI === Sand patch tipis tanpa rake pattern */}
            <mesh position={[0.3, 0.005, 1.3]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.3, 0.45]} />
              <meshStandardMaterial color="#b8a080" roughness={0.95} />
            </mesh>
            {/* Rocks displaced/scattered */}
            <mesh position={[-0.2, 0.05, 1.4]} rotation={[0.2, 0.4, 0.3]} scale={[0.1, 0.07, 0.09]}>
              <sphereGeometry args={[1, 6, 5]} />
              <meshStandardMaterial color="#6a4838" roughness={0.95} />
            </mesh>
            <mesh position={[0.5, 0.04, 1.15]} rotation={[0.4, 0, 0.2]} scale={[0.08, 0.05, 0.07]}>
              <sphereGeometry args={[1, 6, 5]} />
              <meshStandardMaterial color="#7a6448" roughness={0.95} />
            </mesh>

            {/* === WITHERED BAMBOO GROVE === Stalks broken/dry */}
            {[
              { x: -0.3, z: 1.65, h: 1.0, lean: 0.4 },
              { x: 0.05, z: 1.78, h: 0.6, lean: 0 },
              { x: 0.35, z: 1.7, h: 1.4, lean: -0.3 },
              { x: -0.1, z: 1.85, h: 0.4, lean: 0 },
              { x: 0.5, z: 1.6, h: 0.8, lean: 0.5 },
            ].map((b, i) => (
              <mesh
                key={`drybamboo-${i}`}
                position={[b.x, b.h / 2, b.z]}
                rotation={[0, 0, b.lean]}
              >
                <townCylinderGeometry args={[0.03, 0.04, b.h, 5]} />
                <meshStandardMaterial color="#8a7038" roughness={0.95} />
              </mesh>
            ))}
            {/* Broken bamboo segments di ground (snapped pieces) */}
            <mesh
              position={[0.1, 0.05, 1.4]}
              rotation={[0, 0.3, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.03, 0.03, 0.5, 5]} />
              <meshStandardMaterial color="#7a5828" roughness={0.95} />
            </mesh>
            <mesh
              position={[-0.4, 0.05, 1.3]}
              rotation={[0, -0.4, Math.PI / 2]}
            >
              <townCylinderGeometry args={[0.025, 0.025, 0.4, 5]} />
              <meshStandardMaterial color="#7a5828" roughness={0.95} />
            </mesh>

            {/* === TATTERED NOREN === Single strip remaining torn hanging */}
            {!isLocked && (
              <mesh position={[-0.78, 0.78, 0.05]} rotation={[0, 0, -0.18]}>
                <planeGeometry args={[0.13, 0.28]} />
                <meshStandardMaterial
                  color="#6a4848"
                  roughness={0.95}
                  side={2}
                  transparent
                  opacity={baseOpacity * 0.7}
                />
              </mesh>
            )}

            {/* === ASH PATCHES === Scorch marks scattered di base perimeter */}
            {[
              [-0.6, 0.011, -1.0], [0.7, 0.011, 1.15],
              [1.2, 0.011, -0.4],
            ].map(([x, y, z], i) => (
              <mesh
                key={`ash-${i}`}
                position={[x, y, z]}
                rotation={[-Math.PI / 2, 0, i * 0.4]}
              >
                <circleGeometry args={[0.18, 8]} />
                <meshStandardMaterial color="#3a2010" roughness={1} />
              </mesh>
            ))}

            {/* === OIL/TAR STAIN PATCHES === Dark glossy patches scattered
                di engawa/platform — kerasa polusi lebih heavy dari
                ash kering biasa. */}
            {[
              { pos: [0.3, 0.243, -0.35], r: 0.16 },
              { pos: [-0.5, 0.243, 0.4], r: 0.13 },
              { pos: [0.2, 0.131, 0.5], r: 0.18 },
            ].map((s, i) => (
              <mesh
                key={`tar-${i}`}
                position={s.pos}
                rotation={[-Math.PI / 2, 0, i * 0.6]}
              >
                <circleGeometry args={[s.r, 10]} />
                <meshStandardMaterial
                  color="#1a1208"
                  roughness={0.6}
                  metalness={0.2}
                />
              </mesh>
            ))}

            {/* === MUD PUDDLE === di ground depan genkan stairs (dark
                glossy patch dari air drainage rusak) */}
            <mesh
              position={[-1.6, 0.012, 0.2]}
              rotation={[-Math.PI / 2, 0, 0.3]}
            >
              <circleGeometry args={[0.32, 12]} />
              <meshStandardMaterial
                color="#3a2818"
                roughness={0.4}
                metalness={0.3}
              />
            </mesh>
            {/* Smaller secondary puddle */}
            <mesh
              position={[-2.05, 0.012, -0.15]}
              rotation={[-Math.PI / 2, 0, -0.2]}
            >
              <circleGeometry args={[0.2, 10]} />
              <meshStandardMaterial
                color="#3a2818"
                roughness={0.45}
                metalness={0.25}
              />
            </mesh>

            {/* === DEBRIS PILE === Tumpukan kayu/batu campur di pojok
                belakang kanan, kerasa "puing yang gak dibersihin." */}
            {[
              { pos: [1.3, 0.05, -0.95], scale: [0.18, 0.1, 0.14], rot: 0.3, c: '#6a4828' },
              { pos: [1.4, 0.04, -1.05], scale: [0.14, 0.08, 0.16], rot: -0.5, c: '#7a6448' },
              { pos: [1.25, 0.13, -1.0], scale: [0.12, 0.07, 0.1], rot: 0.6, c: '#5a3820' },
              { pos: [1.42, 0.15, -0.9], scale: [0.1, 0.06, 0.12], rot: 0.2, c: '#7a7080' },
            ].map((d, i) => (
              <mesh
                key={`debris-${i}`}
                position={d.pos}
                rotation={[0.1, d.rot, 0.15]}
                scale={d.scale}
              >
                <townBoxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={d.c} roughness={0.95} />
              </mesh>
            ))}

            {/* === CROW SILHOUETTE === Burung gelap nangkring di patah
                hashira stub corner (post-disaster scavenger vibe). */}
            <mesh position={[-0.7, 0.55, -0.6]}>
              <sphereGeometry args={[0.04, 6, 5]} />
              <meshBasicMaterial color="#0a0604" />
            </mesh>
            <mesh position={[-0.7, 0.6, -0.6]}>
              <sphereGeometry args={[0.025, 6, 5]} />
              <meshBasicMaterial color="#0a0604" />
            </mesh>
            <mesh position={[-0.69, 0.6, -0.575]}>
              <coneGeometry args={[0.008, 0.025, 4]} />
              <meshBasicMaterial color="#3a2818" />
            </mesh>

            {/* === DEAD WISTERIA === replace purified wisteria — dry brown
                droops di back-right corner hashira (mirror slot). */}
            {[0.32, 0.46, 0.6, 0.74, 0.88].map((y, i) => (
              <mesh
                key={`deadwist-${i}`}
                position={[0.74, y, 0.64 + (i % 2) * 0.015]}
              >
                <sphereGeometry args={[0.025 + (i % 2) * 0.008, 5, 4]} />
                <meshStandardMaterial color="#6a4828" roughness={0.95} />
              </mesh>
            ))}
          </>
        )}
      </group>
    );
  }, [visited, isLocked, isRestored, armeniacaCount, baseOpacity]);

  return (
    <group
      ref={groupRef}
      position={[7, 0, -1]}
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
      {/* Mobile tap-target — larger invisible cylinder */}
      <mesh position={[0, 0.5, 0]} visible={false}>
        <townCylinderGeometry args={[isMobile ? 2.3 : 1.7, isMobile ? 2.3 : 1.7, 1.5, 8]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Building meshes di-wrap di inner group dengan scale uniform.
          1.6x dipilih supaya footprint Arsip kerasa landmark setara
          Telaga (radius rim ~1.6) di sisi timur. */}
      {building}

      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, 2.3, 0]} center distanceFactor={10} occlude={false}>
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
              Perpustakaan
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
              {petakState === 'restored'
                ? 'Rak berdiri lagi'
                : petakState === 'drought'
                ? 'Setengah runtuh'
                : 'Belum terbuka'}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
