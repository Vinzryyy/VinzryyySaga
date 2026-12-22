/**
 * Honden (shrine main hall) + TwinTowerComplex wrapper.
 *
 * Honden — bangunan kayu raised di tengah dua yagura. Stone base
 * (kasarakeyaku platform) → wooden body dgn pillar (hashira) + kōshi
 * lattice wall panels → kara-hafu cusped gable doorway sentral → curved
 * irimoya roof dgn deep overhanging eaves + chigi forked finials +
 * katsuogi cylindrical logs along ridge.
 *
 * TwinTowerComplex — composite: 2× ClockTower (X offset) + Honden
 * (center) + 2× AnniversaryGlow (per-tower).
 */

import React from 'react';
import * as THREE from 'three';
import { TOWER, HALL } from './constants';
import { ClockTower, AnniversaryGlow } from './ClockTower';
import '../kit/register';

// ============================================================================
// KaraHafuDoorway — cusped/ogee curved gable above doorway. Iconic
// Japanese architectural feature. Simulate dgn 3 stacked elements:
// rectangular doorway recess + 2 ogee curve segments di atas.
// ============================================================================
const KaraHafuDoorway = () => {
  const recessColor = '#2a1808';
  const woodColor = '#6a4828';
  const W = HALL.doorwayWidth;
  const H = HALL.doorwayHeight;
  const archH = HALL.karahafuHeight;

  return (
    <group>
      {/* Recessed doorway opening */}
      <mesh position={[0, H / 2, 0]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial
          color={recessColor}
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Door frame — wood lintel + jambs */}
      <mesh position={[-W / 2 - 0.04, H / 2, 0.015]}>
        <townBoxGeometry args={[0.08, H + 0.05, 0.05]} />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>
      <mesh position={[W / 2 + 0.04, H / 2, 0.015]}>
        <townBoxGeometry args={[0.08, H + 0.05, 0.05]} />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>
      <mesh position={[0, H + 0.04, 0.015]}>
        <townBoxGeometry args={[W + 0.16, 0.08, 0.05]} />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>
      {/* Kara-hafu cusped gable — 2 curved segments meeting at peak.
          Simplified dgn 3 narrow boxes forming ogee silhouette. */}
      {/* Left curve segment (going up + in) */}
      <mesh
        position={[-W * 0.25, H + 0.08 + archH * 0.3, 0.02]}
        rotation={[0, 0, 0.35]}
      >
        <townBoxGeometry args={[W * 0.6, 0.08, 0.05]} />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>
      {/* Right curve segment */}
      <mesh
        position={[W * 0.25, H + 0.08 + archH * 0.3, 0.02]}
        rotation={[0, 0, -0.35]}
      >
        <townBoxGeometry args={[W * 0.6, 0.08, 0.05]} />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>
      {/* Top peak (small horizontal cap) */}
      <mesh position={[0, H + archH * 0.85, 0.02]}>
        <townBoxGeometry args={[W * 0.25, 0.06, 0.05]} />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>
      {/* Triangular gable fill above doorway (under cusped curves) —
          dark plaster panel */}
      <mesh position={[0, H + archH * 0.45, 0]}>
        <planeGeometry args={[W * 0.85, archH * 0.7]} />
        <meshStandardMaterial
          color={'#a89878'}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Threshold step (stone) */}
      <mesh position={[0, 0.04, 0.08]}>
        <townBoxGeometry args={[W + 0.2, 0.08, 0.16]} />
        <meshStandardMaterial
          color={'#8a8278'}
          roughness={0.92}
        />
      </mesh>
    </group>
  );
};

// ============================================================================
// KoshiPanel — wood lattice wall panel (rectangular). Used between
// pillars on facade.
// ============================================================================
const KoshiPanel = ({ width, height }) => {
  const woodColor = '#6a4828';
  const woodLight = '#8a6038';
  const div = HALL.koshiPanelDivisions;
  const barT = 0.012;
  const halfW = width / 2;
  const halfH = height / 2;
  const stepX = width / div;
  const stepY = height / div;

  return (
    <group>
      {/* Outer frame */}
      <mesh position={[0, halfH + 0.02, 0]}>
        <townBoxGeometry args={[width + 0.05, 0.04, 0.04]} />
        <meshStandardMaterial color={woodColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, -halfH - 0.02, 0]}>
        <townBoxGeometry args={[width + 0.05, 0.04, 0.04]} />
        <meshStandardMaterial color={woodColor} roughness={0.85} />
      </mesh>
      <mesh position={[halfW + 0.02, 0, 0]}>
        <townBoxGeometry args={[0.04, height, 0.04]} />
        <meshStandardMaterial color={woodColor} roughness={0.85} />
      </mesh>
      <mesh position={[-halfW - 0.02, 0, 0]}>
        <townBoxGeometry args={[0.04, height, 0.04]} />
        <meshStandardMaterial color={woodColor} roughness={0.85} />
      </mesh>
      {/* Paper backplate */}
      <mesh position={[0, 0, -0.005]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color={'#e8c898'}
          emissive={'#c89868'}
          emissiveIntensity={0.2}
          roughness={0.6}
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Vertical bars */}
      {Array.from({ length: div + 1 }, (_, i) => {
        if (i === 0 || i === div) return null;
        const x = -halfW + i * stepX;
        return (
          <mesh key={`vp-${i}`} position={[x, 0, 0.01]}>
            <townBoxGeometry args={[barT, height, 0.014]} />
            <meshStandardMaterial color={woodLight} roughness={0.78} />
          </mesh>
        );
      })}
      {/* Horizontal bars */}
      {Array.from({ length: div + 1 }, (_, i) => {
        if (i === 0 || i === div) return null;
        const y = -halfH + i * stepY;
        return (
          <mesh key={`hp-${i}`} position={[0, y, 0.01]}>
            <townBoxGeometry args={[width, barT, 0.014]} />
            <meshStandardMaterial color={woodLight} roughness={0.78} />
          </mesh>
        );
      })}
    </group>
  );
};

// ============================================================================
// IrimoyaCurvedRoof — large hip-and-gable roof utk honden. Lebih dalam
// eaves, lebih besar dari yagura roof.
// ============================================================================
const IrimoyaCurvedRoof = () => {
  const roofColor = '#3a3838';
  const roofTrim = '#5a3a18';
  const W = HALL.roofWidth;
  const D = HALL.roofDepth;
  const H = HALL.roofHeight;


  // RESTORED — full clean roof
  return (
    <group position={[0, HALL.roofBaseY, 0]}>
      <mesh position={[0, H * 0.4, 0]}>
        <townBoxGeometry args={[W, H * 0.65, D]} />
        <meshStandardMaterial color={roofColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, H * 0.85, 0]}>
        <townBoxGeometry args={[W * 0.85, H * 0.35, D * 0.7]} />
        <meshStandardMaterial color={roofColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <townBoxGeometry args={[W + 0.05, 0.06, D + 0.05]} />
        <meshStandardMaterial color={roofTrim} roughness={0.85} />
      </mesh>
      {[
        [W / 2, D / 2],
        [-W / 2, D / 2],
        [W / 2, -D / 2],
        [-W / 2, -D / 2],
      ].map(([x, z], i) => (
        <mesh
          key={`hupturn-${i}`}
          position={[x, H * 0.5 + HALL.roofUpturn / 2, z]}
        >
          <coneGeometry args={[0.18, HALL.roofUpturn, 4]} />
          <meshStandardMaterial color={roofColor} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};

// ============================================================================
// ChigiKatsuogi — chigi (X-shaped forked finials di gable ends) +
// katsuogi (cylindrical logs along roof ridge). Drought variant: 1 chigi
// fork broken/missing, fewer katsuogi, moss overlays.
// ============================================================================
const ChigiKatsuogi = () => {
  const woodColor = '#6a4828';
  const trimColor = '#a87838';
  const goldColor = '#c89860';

  const chigiZ = HALL.roofDepth / 2 - 0.05;
  const chigiSpread = 0.15;

  return (
    <group position={[0, HALL.roofTopY, 0]}>
      {/* === CHIGI === Front chigi intact (or broken if drought),
          back chigi: missing 1 fork di drought */}
      {[chigiZ, -chigiZ].map((z, i) => {
        const breakRightFork = false;
        const tiltLeftFork = false;
        return (
          <group key={`chigi-${i}`} position={[0, HALL.chigiHeight * 0.5, z]}>
            {/* Left fork — tilted di drought (broken hinge) */}
            <mesh
              position={[-chigiSpread, tiltLeftFork ? -0.05 : 0, 0]}
              rotation={[0, 0, tiltLeftFork ? 0.55 : 0.25]}
            >
              <townBoxGeometry
                args={[HALL.chigiThickness, HALL.chigiHeight, HALL.chigiThickness]}
              />
              <meshStandardMaterial color={woodColor} roughness={0.95} />
            </mesh>
            {/* Right fork — hilang kalau drought + isBackChigi */}
            {!breakRightFork && (
              <mesh position={[chigiSpread, 0, 0]} rotation={[0, 0, -0.25]}>
                <townBoxGeometry
                  args={[HALL.chigiThickness, HALL.chigiHeight, HALL.chigiThickness]}
                />
                <meshStandardMaterial color={woodColor} roughness={0.85} />
              </mesh>
            )}
            {/* Stub remnant kalau broken */}
            {breakRightFork && (
              <mesh
                position={[chigiSpread, -HALL.chigiHeight * 0.3, 0]}
                rotation={[0, 0, -0.25]}
              >
                <townBoxGeometry
                  args={[HALL.chigiThickness, HALL.chigiHeight * 0.35, HALL.chigiThickness]}
                />
                <meshStandardMaterial color={woodColor} roughness={0.95} />
              </mesh>
            )}
            {/* Cross brace */}
            <mesh position={[0, -HALL.chigiHeight * 0.15, 0]}>
              <townBoxGeometry args={[chigiSpread * 2.5, 0.02, HALL.chigiThickness]} />
              <meshStandardMaterial color={trimColor} roughness={0.82} />
            </mesh>
            {/* Finial caps — only render if not broken */}
            {!tiltLeftFork && (
              <mesh
                position={[
                  -chigiSpread - Math.sin(0.25) * HALL.chigiHeight * 0.5,
                  HALL.chigiHeight * 0.5,
                  0,
                ]}
              >
                <sphereGeometry args={[0.04, 8, 6]} />
                <meshStandardMaterial
                  color={goldColor}
                  emissive={'#e8a868'}
                  emissiveIntensity={0.3}
                  roughness={0.5}
                  metalness={0.4}
                />
              </mesh>
            )}
            {!breakRightFork && (
              <mesh
                position={[
                  chigiSpread + Math.sin(0.25) * HALL.chigiHeight * 0.5,
                  HALL.chigiHeight * 0.5,
                  0,
                ]}
              >
                <sphereGeometry args={[0.04, 8, 6]} />
                <meshStandardMaterial
                  color={goldColor}
                  emissive={'#e8a868'}
                  emissiveIntensity={0.3}
                  roughness={0.5}
                  metalness={0.4}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* === KATSUOGI === cylindrical logs along roof ridge.
          Drought: drop middle log, tilt outer ones */}
      {Array.from({ length: HALL.katsuogiCount }, (_, i) => {
        // Skip middle log di drought (broken)
        const totalLen = (HALL.roofDepth - 0.3) * 0.7;
        const step = totalLen / (HALL.katsuogiCount - 1);
        const zPos = -totalLen / 2 + i * step;
        const tiltZ = 0;
        return (
          <group
            key={`katsuogi-${i}`}
            position={[0, 0.04, zPos]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <mesh rotation={[0, 0, Math.PI / 2 + tiltZ]}>
              <townCylinderGeometry
                args={[HALL.katsuogiRadius, HALL.katsuogiRadius, HALL.katsuogiLength, 10]}
              />
              <meshStandardMaterial
                color={woodColor}
                roughness={0.85}
              />
            </mesh>
            <mesh
              position={[HALL.katsuogiLength / 2, 0, 0]}
              rotation={[0, 0, Math.PI / 2 + tiltZ]}
            >
              <circleGeometry args={[HALL.katsuogiRadius, 10]} />
              <meshStandardMaterial color={trimColor} roughness={0.78} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};


// ============================================================================
// Honden — main shrine body composition.
// ============================================================================
export const Honden = () => {
  const stoneColor = '#8a8278';
  const stoneDark = '#6a6258';
  const plasterColor = '#d8c8a8';
  const woodColor = '#6a4828';

  const halfW = HALL.width / 2;
  const halfD = HALL.depth / 2;
  const baseY = HALL.baseHeight;

  // Pillar positions along front face (+Z facing)
  const pillarStep = HALL.width / (HALL.pillarCount - 1);
  const pillarXs = Array.from({ length: HALL.pillarCount }, (_, i) =>
    -halfW + i * pillarStep,
  );

  // Doorway centered — skip the panel slot just left of center (door fills
  // the gap between middlePillarIdxL and middlePillarIdxL+1).
  const middlePillarIdxL = Math.floor(HALL.pillarCount / 2) - 1;

  return (
    <group>
      {/* === STONE BASE (raised podium) === */}
      <mesh position={[0, baseY / 2, 0]}>
        <townBoxGeometry
          args={[
            HALL.width + HALL.baseOverhang * 2,
            baseY,
            HALL.depth + HALL.baseOverhang * 2,
          ]}
        />
        <meshStandardMaterial color={stoneColor} roughness={0.92} />
      </mesh>
      {/* Stone base top trim */}
      <mesh position={[0, baseY + 0.02, 0]}>
        <townBoxGeometry
          args={[
            HALL.width + HALL.baseOverhang * 2 + 0.04,
            0.04,
            HALL.depth + HALL.baseOverhang * 2 + 0.04,
          ]}
        />
        <meshStandardMaterial color={stoneDark} roughness={0.9} />
      </mesh>

      {/* === BODY === plaster walls (4 faces). Replace cuboid with 4
          plane walls supaya doorway recess + lattice bisa di overlay
          tanpa Z-fighting. Keep simple: single body box for backing,
          ornament di-overlay. */}
      <mesh position={[0, baseY + HALL.bodyHeight / 2, 0]}>
        <townBoxGeometry args={[HALL.width, HALL.bodyHeight, HALL.depth]} />
        <meshStandardMaterial color={plasterColor} roughness={0.9} />
      </mesh>

      {/* === ENGAWA (front veranda) === narrow wood platform protruding
          beyond front face, all along width */}
      <mesh position={[0, baseY + HALL.engawaHeight / 2, halfD + HALL.engawaDepth / 2]}>
        <townBoxGeometry
          args={[HALL.width + HALL.baseOverhang, HALL.engawaHeight, HALL.engawaDepth]}
        />
        <meshStandardMaterial color={woodColor} roughness={0.82} />
      </mesh>

      {/* === PILLARS (hashira) === wooden columns di front, supporting roof eaves.
          Run full height from base top to body top. */}
      {pillarXs.map((x, i) => (
        <mesh
          key={`hashira-${i}`}
          position={[x, baseY + HALL.bodyHeight / 2, halfD + 0.04]}
        >
          <townCylinderGeometry
            args={[HALL.pillarRadius, HALL.pillarRadius, HALL.bodyHeight, 8]}
          />
          <meshStandardMaterial color={woodColor} roughness={0.85} />
        </mesh>
      ))}

      {/* === FRONT FACADE ornaments === doorway center + lattice panels
          on either side */}
      <group position={[0, baseY, halfD + 0.003]}>
        {/* Kara-hafu doorway, centered */}
        <KaraHafuDoorway />
        {/* Kōshi panels between pillars (excluding middle 2 around door) */}
        {pillarXs.slice(0, -1).map((x, i) => {
          if (i === middlePillarIdxL) return null; // door slot
          const panelW = pillarStep - HALL.pillarRadius * 2 - 0.04;
          const xCenter = x + pillarStep / 2;
          const yCenter = HALL.koshiPanelYStart + HALL.koshiPanelHeight / 2;
          return (
            <group
              key={`koshi-${i}`}
              position={[xCenter, yCenter, 0.02]}
            >
              <KoshiPanel
                width={panelW}
                height={HALL.koshiPanelHeight}
              />
            </group>
          );
        })}
      </group>

      {/* === BACK FACADE === pilars + lattice all the way (no door) */}
      {pillarXs.map((x, i) => (
        <mesh
          key={`hashira-back-${i}`}
          position={[x, baseY + HALL.bodyHeight / 2, -halfD - 0.04]}
        >
          <townCylinderGeometry
            args={[HALL.pillarRadius, HALL.pillarRadius, HALL.bodyHeight, 8]}
          />
          <meshStandardMaterial color={woodColor} roughness={0.85} />
        </mesh>
      ))}
      <group
        position={[0, baseY, -halfD - 0.003]}
        rotation={[0, Math.PI, 0]}
      >
        {pillarXs.slice(0, -1).map((x, i) => {
          const panelW = pillarStep - HALL.pillarRadius * 2 - 0.04;
          const xCenter = x + pillarStep / 2;
          const yCenter = HALL.koshiPanelYStart + HALL.koshiPanelHeight / 2;
          return (
            <group
              key={`koshi-back-${i}`}
              position={[xCenter, yCenter, 0.02]}
            >
              <KoshiPanel
                width={panelW}
                height={HALL.koshiPanelHeight}
              />
            </group>
          );
        })}
      </group>

      {/* === SIDE WALLS — single kōshi panel each (mostly hidden by towers) */}
      <group
        position={[halfW + 0.003, baseY, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <group
          position={[0, HALL.koshiPanelYStart + HALL.koshiPanelHeight / 2, 0.02]}
        >
          <KoshiPanel
            width={HALL.depth * 0.7}
            height={HALL.koshiPanelHeight}
          />
        </group>
      </group>
      <group
        position={[-halfW - 0.003, baseY, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <group
          position={[0, HALL.koshiPanelYStart + HALL.koshiPanelHeight / 2, 0.02]}
        >
          <KoshiPanel
            width={HALL.depth * 0.7}
            height={HALL.koshiPanelHeight}
          />
        </group>
      </group>

      {/* === MAIN ROOF === irimoya curved hip-and-gable */}
      <IrimoyaCurvedRoof />

      {/* === CHIGI + KATSUOGI === roof ridge ornaments */}
      <ChigiKatsuogi />

      {/* === RUIN OVERLAY === drought-only moss + cracks + rubble +
          broken pillar */}
    </group>
  );
};

// ============================================================================
// TwinTowerComplex — root composite: 2× ClockTower (yagura) + Honden
// di tengah + AnniversaryGlow per-tower.
// ============================================================================
export const TwinTowerComplex = () => {
  const xOff = TOWER.twinXOffset;

  return (
    <group>
      {/* Honden di tengah — render dulu supaya yagura overlap di edge */}
      <Honden />

      {/* Yagura kiri */}
      <group position={[-xOff, 0, 0]}>
        <ClockTower />
        <AnniversaryGlow />
      </group>

      {/* Yagura kanan */}
      <group position={[+xOff, 0, 0]}>
        <ClockTower />
        <AnniversaryGlow />
      </group>
    </group>
  );
};
