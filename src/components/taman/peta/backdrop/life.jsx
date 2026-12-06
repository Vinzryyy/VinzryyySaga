/**
 * Peta — Kehidupan yang kembali: kunang-kunang, kupu-kupu, kelopak aprikot (dan titik sebar aman bersama).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useContext, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PetaWalkContext } from '../walk/context';

// Partikel titik berukuran dunia (sizeAttenuation) membesar tanpa batas
// saat lewat dekat kamera; di mode jalan jadi cakram pucat selebar layar.
// Ukuran tampil dibatasi 4% tinggi layar (scale = setengah tinggi
// framebuffer, jadi sama di semua DPR) dan partikel yang lebih dekat dari
// ±1 m memudar. Dari udara kamera belasan meter jauhnya: tidak berubah.
export const nearSafePoints = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('uniform float scale;', 'uniform float scale;\nvarying float vNearFade;')
    .replace(
      '#include <logdepthbuf_vertex>',
      'vNearFade = smoothstep( 0.3, 1.2, - mvPosition.z );\n\tgl_PointSize = min( gl_PointSize, scale * 0.08 );\n\t#include <logdepthbuf_vertex>',
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('uniform float opacity;', 'uniform float opacity;\nvarying float vNearFade;')
    .replace('#include <opaque_fragment>', 'diffuseColor.a *= vNearFade;\n\t#include <opaque_fragment>');
};

// ApricotPetals — purified-only falling petals dari sky high (10-14y)
// turun perlahan ke 0.2y, kemudian respawn di atas. Drift X tipis +
// gentle rotation (handled via Y bob since particle is point, not mesh).
// Tone soft warm peach + emissive subtle — apricot petals tribute ke
// Armeniaca etymology (apricot = pohon yang nolak mati di pusat peta).
// Sparse intentionally — bukan snowstorm, lebih kerasa "ada yang
// melepaskan harapan dari langit".
export const ApricotPetals = ({ count = 50 }) => {
  const ref = useRef();
  // Ukuran titik dalam satuan dunia: 0,32 pas dilihat dari udara, tapi
  // di tinggi mata kelopak terdekat jadi cakram selebar 32 cm.
  const walking = useContext(PetaWalkContext);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 32;
      arr[i * 3 + 1] = Math.random() * 12 + 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    return arr;
  }, [count]);
  const drifts = useMemo(() => {
    const arr = new Float32Array(count * 2); // [vy, vx]
    for (let i = 0; i < count; i++) {
      arr[i * 2] = -0.018 - Math.random() * 0.012; // slow fall
      arr[i * 2 + 1] = (Math.random() - 0.5) * 0.018; // horizontal drift
    }
    return arr;
  }, [count]);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const arr = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += drifts[i * 2] * delta * 60;
      // Petal wobble — sine on X based on Y level
      arr[i * 3] +=
        drifts[i * 2 + 1] * delta * 60 + Math.sin(t * 0.6 + i) * 0.002;
      if (arr[i * 3 + 1] < 0.2) {
        arr[i * 3 + 1] = 12 + Math.random() * 2;
        arr[i * 3] = (Math.random() - 0.5) * 32;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 32;
      }
      if (arr[i * 3] > 18) arr[i * 3] = -18;
      if (arr[i * 3] < -18) arr[i * 3] = 18;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        {/* args, bukan array/count: jumlah titik berubah saat mode ponsel ↔ desktop
            (HP diputar) dan three tidak bisa mengubah ukuran buffer yang sama. */}
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={walking ? 0.085 : 0.32}
        onBeforeCompile={nearSafePoints}
        color="#f8b890"
        transparent
        opacity={0.62}
        sizeAttenuation
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

// Fireflies — sphere kecil emissive yg drift Lissajous di sekitar
// scene. Pulse intensity per partikel dgn phase random. Kerasa taman
// hidup, bukan diorama statis. Density terbatas (12 desktop / 6 mobile)
// supaya gak overload performance.
const FIREFLY_COUNT_DESKTOP = 12;
const FIREFLY_COUNT_MOBILE = 6;
const Firefly = ({ def }) => {
  const ref = useRef();
  const matRef = useRef();
  // Mode jalan: bola r 0,055 di tinggi mata = bola tenis menyala; kecilkan.
  const walking = useContext(PetaWalkContext);
  useFrame((state) => {
    if (!ref.current || !matRef.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.x =
      def.cx + Math.sin(t * def.freqX + def.phaseX) * def.ampX;
    ref.current.position.y =
      def.cy + Math.sin(t * def.freqY + def.phaseY) * def.ampY;
    ref.current.position.z =
      def.cz + Math.cos(t * def.freqZ + def.phaseZ) * def.ampZ;
    const pulse = 0.55 + Math.sin(t * def.pulseFreq + def.pulsePhase) * 0.4;
    matRef.current.emissiveIntensity = pulse;
    matRef.current.opacity = 0.65 + Math.sin(t * def.pulseFreq + def.pulsePhase) * 0.3;
  });
  return (
    <mesh ref={ref} scale={walking ? 0.34 : 1}>
      <sphereGeometry args={[0.055, 8, 6]} />
      <meshStandardMaterial
        ref={matRef}
        color="#fff0a0"
        emissive="#ffd060"
        emissiveIntensity={0.9}
        transparent
        opacity={0.85}
        toneMapped={false}
      />
    </mesh>
  );
};
export const Fireflies = ({ isMobile }) => {
  const count = isMobile ? FIREFLY_COUNT_MOBILE : FIREFLY_COUNT_DESKTOP;
  const defs = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      // Cluster lebih dekat ke pohon tengah (radius 1.8-4.5) — kerasa
      // mereka shelter di sekitar satu-satunya yg masih hidup.
      const theta = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const r = 1.8 + Math.random() * 2.7;
      arr.push({
        cx: Math.cos(theta) * r,
        cy: 1.0 + Math.random() * 1.8,
        cz: Math.sin(theta) * r,
        ampX: 0.7 + Math.random() * 1.1,
        ampY: 0.25 + Math.random() * 0.45,
        ampZ: 0.7 + Math.random() * 1.1,
        freqX: 0.25 + Math.random() * 0.35,
        freqY: 0.55 + Math.random() * 0.45,
        freqZ: 0.3 + Math.random() * 0.35,
        phaseX: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
        phaseZ: Math.random() * Math.PI * 2,
        pulseFreq: 0.7 + Math.random() * 0.7,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, [count]);
  return defs.map((def, i) => <Firefly key={`ff-${i}`} def={def} />);
};

// Butterflies — purified-only kupu-kupu fluttering scatter di scene.
// Tiap kupu: 2 box wings dengan flap animation (rotation Y sin freq
// 6-9Hz), low-mid altitude Lissajous orbit dgn larger amplitude dari
// firefly (8-14 radius). Palette warm peach/pink/cream/amber.
// Bigger dari firefly (size 0.12 vs 0.055) supaya keliatan dari peta
// scale. Deterministic seed for stable layout.
const BUTTERFLY_PALETTE = [
  '#f4a8a0', // peach
  '#fbd8d8', // soft pink
  '#fff0d8', // cream
  '#f4b890', // warm amber
  '#e88a98', // dusty rose
  '#f8c4a0', // soft peach
];
const Butterfly = ({ def }) => {
  const ref = useRef();
  // Mode jalan: sayap kotak 12 cm (±70 cm skala manusia) di tinggi mata
  // terbaca seperti kartu terbang; kecilkan jadi ukuran kupu-kupu.
  const walking = useContext(PetaWalkContext);
  const leftWingRef = useRef();
  const rightWingRef = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    // Lissajous body motion
    ref.current.position.x =
      def.cx + Math.sin(t * def.freqX + def.phaseX) * def.ampX;
    ref.current.position.y =
      def.cy + Math.sin(t * def.freqY + def.phaseY) * def.ampY;
    ref.current.position.z =
      def.cz + Math.cos(t * def.freqZ + def.phaseZ) * def.ampZ;
    // Body yaw — turn toward direction of travel (tangent to Lissajous)
    const vx = Math.cos(t * def.freqX + def.phaseX) * def.freqX * def.ampX;
    const vz = -Math.sin(t * def.freqZ + def.phaseZ) * def.freqZ * def.ampZ;
    ref.current.rotation.y = Math.atan2(vx, vz);
    // Wing flap — fast oscillation rotation around z
    const flap = Math.sin(t * def.flapFreq + def.flapPhase) * 0.7;
    if (leftWingRef.current) leftWingRef.current.rotation.y = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.y = -flap;
  });
  return (
    <group ref={ref} scale={walking ? 0.4 : 1}>
      {/* Body — tiny dark line */}
      <mesh>
        <townBoxGeometry args={[0.012, 0.012, 0.06]} />
        <meshStandardMaterial color="#2a1810" roughness={0.9} />
      </mesh>
      {/* Left wing pivot */}
      <group ref={leftWingRef} position={[-0.005, 0, 0]}>
        <mesh position={[-0.06, 0, 0]}>
          <townBoxGeometry args={[0.12, 0.006, 0.08]} />
          <meshStandardMaterial
            color={def.color}
            emissive={def.color}
            emissiveIntensity={0.2}
            roughness={0.6}
            side={2}
          />
        </mesh>
      </group>
      {/* Right wing pivot */}
      <group ref={rightWingRef} position={[0.005, 0, 0]}>
        <mesh position={[0.06, 0, 0]}>
          <townBoxGeometry args={[0.12, 0.006, 0.08]} />
          <meshStandardMaterial
            color={def.color}
            emissive={def.color}
            emissiveIntensity={0.2}
            roughness={0.6}
            side={2}
          />
        </mesh>
      </group>
    </group>
  );
};
export const Butterflies = ({ isMobile }) => {
  const count = isMobile ? 6 : 12;
  const defs = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      // Scatter wider than fireflies — kupu-kupu jelajahin seluruh peta
      const theta = (i / count) * Math.PI * 2 + ((i * 19) % 13) * 0.18;
      const r = 4 + ((i * 7) % 9);
      arr.push({
        cx: Math.cos(theta) * r,
        cy: 0.6 + ((i * 11) % 5) * 0.25,
        cz: Math.sin(theta) * r,
        ampX: 1.2 + ((i * 13) % 5) * 0.4,
        ampY: 0.3 + ((i * 17) % 4) * 0.15,
        ampZ: 1.2 + ((i * 23) % 5) * 0.4,
        freqX: 0.18 + ((i * 19) % 7) * 0.04,
        freqY: 0.35 + ((i * 29) % 7) * 0.05,
        freqZ: 0.2 + ((i * 31) % 7) * 0.04,
        phaseX: ((i * 37) % 100) * 0.063,
        phaseY: ((i * 41) % 100) * 0.063,
        phaseZ: ((i * 43) % 100) * 0.063,
        flapFreq: 7 + ((i * 11) % 4) * 0.5,
        flapPhase: ((i * 53) % 100) * 0.063,
        color: BUTTERFLY_PALETTE[i % BUTTERFLY_PALETTE.length],
      });
    }
    return arr;
  }, [count]);
  return defs.map((def, i) => <Butterfly key={`bf-${i}`} def={def} />);
};
