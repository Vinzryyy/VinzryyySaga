/**
 * Peta — Langit Peta: bintang, bintang jatuh, bulan dan kawanan burung.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useContext, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playSfx } from '../../../../lib/townSfx';
import { PetaWalkContext } from '../walk/context';
import { lerp } from '../mathUtil';

// Birds flock — 5 small bird silhouettes flying across sky di V-formation.
// Loop traversal dari kiri ke kanan tiap 40 detik. Tiap bird = 2 small
// boxes angled sebagai V wings (silhouette far-away).
const BIRD_FORMATION = [
  { dx: 0, dz: 0 },
  { dx: -0.5, dz: 0.4 },
  { dx: 0.5, dz: 0.4 },
  { dx: -1, dz: 0.8 },
  { dx: 1, dz: 0.8 },
];
const Bird = ({ position }) => (
  <group position={position}>
    <mesh position={[-0.06, 0, 0]} rotation={[0, 0, -0.4]}>
      <townBoxGeometry args={[0.13, 0.018, 0.018]} />
      <meshBasicMaterial color="#0a0d14" />
    </mesh>
    <mesh position={[0.06, 0, 0]} rotation={[0, 0, 0.4]}>
      <townBoxGeometry args={[0.13, 0.018, 0.018]} />
      <meshBasicMaterial color="#0a0d14" />
    </mesh>
  </group>
);
export const BirdsFlock = () => {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const cycleDur = 38;
    const cycleProgress = (t % cycleDur) / cycleDur;
    // Fly across diagonal: far-left far-back → far-right closer
    const startX = -22, endX = 22;
    const startZ = -16, endZ = -8;
    const baseY = 9.5;
    groupRef.current.position.x = startX + (endX - startX) * cycleProgress;
    groupRef.current.position.z = startZ + (endZ - startZ) * cycleProgress;
    groupRef.current.position.y = baseY + Math.sin(t * 0.6) * 0.3;
  });
  return (
    <group ref={groupRef}>
      {BIRD_FORMATION.map((b, i) => (
        <Bird key={`bird-${i}`} position={[b.dx, 0, b.dz]} />
      ))}
    </group>
  );
};

// Twinkling stars di langit malam — taman senja makin malam, bintang
// muncul di atas. Single Points mesh dgn material opacity oscillation
// sebagai twinkle global (per-vertex twinkle butuh shader, overkill
// utk scope ini). Posisi semi-hemispherical di atas peta.
export const Stars = ({ count = 80 }) => {
  const ref = useRef();
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Spread di hemisphere atas — radius 18-26, y 6-18.
      const theta = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * 8;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = 6 + Math.random() * 12;
      arr[i * 3 + 2] = Math.sin(theta) * r;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (!ref.current || !ref.current.material) return;
    const t = state.clock.elapsedTime;
    ref.current.material.opacity = 0.55 + Math.sin(t * 0.55) * 0.18;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        {/* args, bukan array/count: jumlah titik berubah saat mode ponsel ↔ desktop
            (HP diputar) dan three tidak bisa mengubah ukuran buffer yang sama. */}
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.09}
        color="#fff8e0"
        transparent
        opacity={0.65}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

// Shooting star — hero moment yg streaks across sky periodically.
// Idle 12-37s antar shoot, active ~1.8s saat lewat. Trail dibentuk
// dari 8 sphere yg stack di local -X, opacity & scale decay ke tail.
// Group rotated around Y supaya trail align sama motion direction.
// Bloom postprocessing nge-amplify cahayanya jadi "sinematik magis".
const SHOOTING_STAR_SEGMENTS = 8;
const SHOOTING_STAR_DURATION = 1.8;
export const ShootingStar = () => {
  const groupRef = useRef();
  const stateRef = useRef({
    active: false,
    t0: 0,
    // First shoot fires ~5-8s after fly-in begins
    nextAt: 5 + Math.random() * 3,
    start: [0, 0, 0],
    end: [0, 0, 0],
    angle: 0,
  });

  useFrame((state) => {
    const s = stateRef.current;
    const t = state.clock.elapsedTime;
    if (!s.active) {
      if (t >= s.nextAt) {
        // Plan a new path across sky perimeter
        const startAngle = Math.random() * Math.PI * 2;
        const endAngle = startAngle + Math.PI + (Math.random() - 0.5) * 1.2;
        const startR = 22 + Math.random() * 6;
        const endR = 22 + Math.random() * 6;
        const startY = 11 + Math.random() * 5;
        const endY = startY - 2 - Math.random() * 3;
        s.start = [
          Math.cos(startAngle) * startR,
          startY,
          Math.sin(startAngle) * startR,
        ];
        s.end = [
          Math.cos(endAngle) * endR,
          endY,
          Math.sin(endAngle) * endR,
        ];
        const dx = s.end[0] - s.start[0];
        const dz = s.end[2] - s.start[2];
        s.angle = Math.atan2(dz, dx);
        s.t0 = t;
        s.active = true;
        if (groupRef.current) groupRef.current.visible = true;
      }
      return;
    }
    const u = (t - s.t0) / SHOOTING_STAR_DURATION;
    if (u >= 1) {
      s.active = false;
      s.nextAt = t + 12 + Math.random() * 25;
      if (groupRef.current) groupRef.current.visible = false;
      return;
    }
    if (!groupRef.current) return;
    groupRef.current.position.set(
      lerp(s.start[0], s.end[0], u),
      lerp(s.start[1], s.end[1], u),
      lerp(s.start[2], s.end[2], u),
    );
    groupRef.current.rotation.y = -s.angle;
  });

  const segments = useMemo(() => {
    const arr = [];
    for (let i = 0; i < SHOOTING_STAR_SEGMENTS; i++) {
      const tnorm = i / (SHOOTING_STAR_SEGMENTS - 1);
      arr.push({
        idx: i,
        offset: -i * 0.28,
        scale: 1 - tnorm * 0.82,
        opacity: 1 - tnorm * 0.95,
      });
    }
    return arr;
  }, []);

  return (
    <group ref={groupRef} visible={false}>
      {segments.map((seg) => (
        <mesh
          key={`ss-${seg.idx}`}
          position={[seg.offset, 0, 0]}
          scale={seg.scale}
        >
          <sphereGeometry args={[0.16, 10, 8]} />
          <meshBasicMaterial
            color="#fff8e8"
            transparent
            opacity={seg.opacity}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

// MoonShafts — light shaft volumetric dari moon position menembus
// dust haze ke ground. 4 cone-shaped beams angled berbeda, additive
// blend supaya glow tipis (bukan solid block). Open-ended cylinder
// (no caps), radius tipis di top (dekat moon) → lebar di bottom
// (menyebar di ground). Mood: dramatic moonlight through dusty air.
const MOON_POS = new THREE.Vector3(-13, 14, -12);

// Mode jalan: dari tinggi mata bulan (r 1,1 di ±23 m) jadi cakram 5,5°
// ber-halo 13° yang menggantung rendah dan bergeser tiap kita melangkah.
// Saat berjalan bulan ditaruh 30 m dari kamera searah barat laut yang
// sama, 24° di atas cakrawala, dan dikecilkan: terasa jauh (tidak ikut
// bergeser) dengan ukuran wajar (±2,3°). Dari udara tidak berubah.
const MOON_WALK_ELEV = 0.42;
const MOON_WALK_DIR = new THREE.Vector3(
  -0.735 * Math.cos(MOON_WALK_ELEV),
  Math.sin(MOON_WALK_ELEV),
  -0.678 * Math.cos(MOON_WALK_ELEV),
).normalize();
const MOON_WALK_DIST = 30;
const MOON_WALK_SCALE = 0.55;
const _moonWalkPos = new THREE.Vector3();

// Moon — sky landmark NW (far from camera). Click → halo burst:
// inner halo opacity 0.18→0.58, outer 0.08→0.33, peak di 10% durasi
// 1.4s lalu decay balik. Bukan glow continuous, jadi gak distract idle.
export const Moon = () => {
  const groupRef = useRef();
  const walking = useContext(PetaWalkContext);
  const walkK = useRef(0);
  const innerHaloRef = useRef();
  const outerHaloRef = useRef();
  const elapsedRef = useRef(0);
  const burstRef = useRef({ active: false, startTime: 0 });
  const DURATION = 1.4;
  const BASE_INNER = 0.18;
  const BASE_OUTER = 0.08;
  const PEAK_INNER = 0.4; // additive on top of base
  const PEAK_OUTER = 0.25;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    elapsedRef.current = t;
    const g = groupRef.current;
    if (g) {
      const target = walking ? 1 : 0;
      let k = walkK.current + (target - walkK.current) * Math.min(1, dt * 2);
      if (Math.abs(target - k) < 1e-3) k = target;
      walkK.current = k;
      if (k === 0) {
        g.position.copy(MOON_POS);
        g.scale.setScalar(1);
      } else {
        _moonWalkPos.copy(state.camera.position).addScaledVector(MOON_WALK_DIR, MOON_WALK_DIST);
        g.position.lerpVectors(MOON_POS, _moonWalkPos, k);
        g.scale.setScalar(1 + (MOON_WALK_SCALE - 1) * k);
      }
    }
    if (!burstRef.current.active) return;
    const inner = innerHaloRef.current;
    const outer = outerHaloRef.current;
    if (!inner || !outer) return;
    const elapsed = t - burstRef.current.startTime;
    if (elapsed >= DURATION) {
      inner.material.opacity = BASE_INNER;
      outer.material.opacity = BASE_OUTER;
      burstRef.current.active = false;
      return;
    }
    const progress = elapsed / DURATION;
    // Spike (0→0.1) then exponential decay (0.1→1)
    const intensity =
      progress < 0.1
        ? progress / 0.1
        : Math.exp(-(progress - 0.1) * 4);
    inner.material.opacity = BASE_INNER + intensity * PEAK_INNER;
    outer.material.opacity = BASE_OUTER + intensity * PEAK_OUTER;
  });

  const handleClick = (e) => {
    e.stopPropagation();
    playSfx('chime');
    burstRef.current = { active: true, startTime: elapsedRef.current };
  };

  return (
    <group
      ref={groupRef}
      position={[-13, 14, -12]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Core moon */}
      <mesh>
        <sphereGeometry args={[1.1, 24, 16]} />
        <meshBasicMaterial color="#fff4d0" toneMapped={false} />
      </mesh>
      {/* Inner halo */}
      <mesh ref={innerHaloRef}>
        <sphereGeometry args={[1.7, 24, 16]} />
        <meshBasicMaterial
          color="#fff4d0"
          transparent
          opacity={BASE_INNER}
          toneMapped={false}
        />
      </mesh>
      {/* Outer halo */}
      <mesh ref={outerHaloRef}>
        <sphereGeometry args={[2.6, 24, 16]} />
        <meshBasicMaterial
          color="#ffe5a0"
          transparent
          opacity={BASE_OUTER}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};
