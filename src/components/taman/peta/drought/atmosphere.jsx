/**
 * Peta — Era kering: debu, garis angin, kilau debu tinggi, burung nasar, asap jauh, gagak.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useContext, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PetaWalkContext } from '../walk/context';
import { nearSafePoints } from '../backdrop/life';

// Sand dust particles — desert wind blowing across the wider scene.
// Lebih luas (radius spread ~22) + lebih banyak (~80 desktop) dari mist,
// drift uni-directional (simulasi wind dari satu arah), low altitude
// (0.1-1.3y) supaya kerasa sand drifting ground-level. Tone warm tan,
// medium opacity supaya kerasa hazy haze tapi belum jadi sandstorm
// (kalau mau intens, naikin opacity & count nanti).
export const SandDust = ({ count = 80 }) => {
  const ref = useRef();
  const walking = useContext(PetaWalkContext);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 44;
      arr[i * 3 + 1] = 0.1 + Math.random() * 1.2;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    return arr;
  }, [count]);
  // Drift uni-directional (wind from -X toward +X) + tiny Z jitter +
  // tiny Y bob supaya gak kerasa flat scrolling.
  const drifts = useMemo(() => {
    const arr = new Float32Array(count * 3); // [vx, vy, vz]
    for (let i = 0; i < count; i++) {
      arr[i * 3] = 0.12 + Math.random() * 0.08; // strong horizontal wind
      arr[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }
    return arr;
  }, [count]);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const arr = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      arr[i * 3] += drifts[i * 3] * delta * 60;
      arr[i * 3 + 1] += drifts[i * 3 + 1] * delta * 60;
      arr[i * 3 + 2] += drifts[i * 3 + 2] * delta * 60;
      // Wrap horizontal — kalau lewat batas kanan, lompat ke kiri
      if (arr[i * 3] > 22) arr[i * 3] = -22;
      if (arr[i * 3 + 2] > 22) arr[i * 3 + 2] = -22;
      if (arr[i * 3 + 2] < -22) arr[i * 3 + 2] = 22;
      // Clamp altitude supaya tetap di low layer
      if (arr[i * 3 + 1] < 0.05) arr[i * 3 + 1] = 1.3;
      if (arr[i * 3 + 1] > 1.4) arr[i * 3 + 1] = 0.1;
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
        size={walking ? 0.2 : 0.55}
        onBeforeCompile={nearSafePoints}
        color="#c89568"
        transparent
        opacity={0.22}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

// WindStreaks — thin elongated lines drifting horizontally (-X → +X)
// di berbagai altitude, lebih dramatic vs dust particles round. Kasih
// sense "angin gersang ngalir konsisten" — visible wind currents.
// Plane flat di sumbu xz (rotation -π/2 sumbu x), elongated along x.
// Opacity rendah supaya subtle, beda intensitas per streak.
export const WindStreaks = ({ count = 12 }) => {
  const refs = useRef([]);
  const defs = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        startX: -22 - Math.random() * 6,
        y: 0.5 + Math.random() * 5,
        z: -22 + Math.random() * 44,
        len: 2.5 + Math.random() * 2.5,
        speed: 1.5 + Math.random() * 1.0,
        opacity: 0.06 + Math.random() * 0.07,
      });
    }
    return arr;
  }, [count]);
  useFrame((_, delta) => {
    refs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.position.x += defs[i].speed * delta;
      if (mesh.position.x > 24) {
        mesh.position.x = -24;
        mesh.position.z = -22 + Math.random() * 44;
      }
    });
  });
  return (
    <>
      {defs.map((d, i) => (
        <mesh
          key={`wind-${i}`}
          ref={(el) => (refs.current[i] = el)}
          position={[d.startX, d.y, d.z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[d.len, 0.04]} />
          <meshBasicMaterial
            color="#d8a878"
            transparent
            opacity={d.opacity}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
};

// High dust shimmer — sky-level (3-7y altitude) warm rose particles,
// drift lebih pelan, lebih sparse. Kasih sense of "air berdebu di
// atmosfer", melengkapi sand dust ground-level. Reinforces depth.
export const HighDustShimmer = ({ count = 40 }) => {
  const ref = useRef();
  const walking = useContext(PetaWalkContext);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 40;
      arr[i * 3 + 1] = 3 + Math.random() * 4;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    return arr;
  }, [count]);
  const drifts = useMemo(() => {
    const arr = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      arr[i * 2] = 0.04 + Math.random() * 0.03;
      arr[i * 2 + 1] = (Math.random() - 0.5) * 0.01;
    }
    return arr;
  }, [count]);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const arr = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      arr[i * 3] += drifts[i * 2] * delta * 60;
      arr[i * 3 + 2] += drifts[i * 2 + 1] * delta * 60;
      if (arr[i * 3] > 20) arr[i * 3] = -20;
      if (arr[i * 3 + 2] > 20) arr[i * 3 + 2] = -20;
      if (arr[i * 3 + 2] < -20) arr[i * 3 + 2] = 20;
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
        size={walking ? 0.3 : 0.7}
        onBeforeCompile={nearSafePoints}
        color="#d8a890"
        transparent
        opacity={0.14}
        sizeAttenuation
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

// DistantCrow — 1 burung silhouette terbang lazy huge-radius circle
// di horizon jauh. Static-y altitude (~8y), radius lebar (28u),
// kerasa "1 burung kesepian di langit kota mati". Echo dari gersang
// CrowsFlock — peta level dapet 1 watcher minimal.
export const DistantCrow = () => {
  const groupRef = useRef();
  const wingLRef = useRef();
  const wingRRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime * 0.08;
    groupRef.current.position.x = Math.cos(t) * 28;
    groupRef.current.position.y = 8 + Math.sin(t * 0.7) * 0.6;
    groupRef.current.position.z = Math.sin(t) * 28;
    groupRef.current.rotation.y = -t + Math.PI / 2;
    if (wingLRef.current && wingRRef.current) {
      const flap = Math.sin(state.clock.elapsedTime * 1.8) * 0.4;
      wingLRef.current.rotation.z = 0.3 + flap;
      wingRRef.current.rotation.z = -0.3 - flap;
    }
  });
  return (
    <group ref={groupRef}>
      <mesh>
        <townBoxGeometry args={[0.5, 0.14, 0.18]} />
        <meshBasicMaterial color="#1a0f12" fog />
      </mesh>
      <mesh ref={wingLRef} position={[0, 0, 0.1]}>
        <townBoxGeometry args={[0.42, 0.025, 0.55]} />
        <meshBasicMaterial color="#1a0f12" fog />
      </mesh>
      <mesh ref={wingRRef} position={[0, 0, -0.1]}>
        <townBoxGeometry args={[0.42, 0.025, 0.55]} />
        <meshBasicMaterial color="#1a0f12" fog />
      </mesh>
    </group>
  );
};

// CirclingVultures — 3 burung gelap berputar pelan tinggi di sky.
// Atmospheric — kerasa "ada yg ngintai kota mati." Beda dari BirdsFlock
// purified (sweet swallows) — vultures bergerak lambat, soliter, di
// ketinggian lebih tinggi. Mirror narrative: kehidupan vs predator.
const VULTURE_DEFS = [
  { center: [-2, 8.5, -3], radius: 4.5, speed: 0.07, phase: 0, scale: 1.0 },
  { center: [3, 9.5, 2], radius: 5.0, speed: 0.05, phase: 2.1, scale: 0.9 },
  { center: [0, 10, -6], radius: 3.8, speed: 0.09, phase: 4.3, scale: 1.1 },
];
const Vulture = ({ def }) => {
  const ref = useRef();
  const wingLRef = useRef();
  const wingRRef = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const angle = t * def.speed + def.phase;
    ref.current.position.x = def.center[0] + Math.cos(angle) * def.radius;
    ref.current.position.z = def.center[2] + Math.sin(angle) * def.radius;
    ref.current.position.y = def.center[1] + Math.sin(t * 0.3 + def.phase) * 0.2;
    // Hadap arah terbang
    ref.current.rotation.y = -angle - Math.PI / 2;
    // Wing flap pelan
    const flap = Math.sin(t * 1.2 + def.phase) * 0.15;
    if (wingLRef.current) wingLRef.current.rotation.z = 0.3 + flap;
    if (wingRRef.current) wingRRef.current.rotation.z = -0.3 - flap;
  });
  return (
    <group ref={ref} scale={def.scale}>
      {/* Body — silhouette gelap (BasicMaterial supaya gak ke-fog mati) */}
      <mesh>
        <sphereGeometry args={[0.08, 6, 4]} />
        <meshBasicMaterial color="#0a0604" />
      </mesh>
      {/* Wing kiri */}
      <mesh ref={wingLRef} position={[0, 0, 0.05]}>
        <townBoxGeometry args={[0.02, 0.04, 0.42]} />
        <meshBasicMaterial color="#0a0604" />
      </mesh>
      {/* Wing kanan */}
      <mesh ref={wingRRef} position={[0, 0, -0.05]}>
        <townBoxGeometry args={[0.02, 0.04, 0.42]} />
        <meshBasicMaterial color="#0a0604" />
      </mesh>
      {/* Tail kecil */}
      <mesh position={[-0.12, 0, 0]}>
        <coneGeometry args={[0.04, 0.12, 4]} />
        <meshBasicMaterial color="#0a0604" />
      </mesh>
    </group>
  );
};
export const CirclingVultures = () => (
  <>
    {VULTURE_DEFS.map((def, i) => (
      <Vulture key={`vlt-${i}`} def={def} />
    ))}
  </>
);

// DistantSmokeWisps — 4 kolom asap tipis naik dari arah CityRuins (luar
// hex ring, fog distance). Vertikal plane dengan opacity pulse + slight
// drift horizontal — "kebakaran sisa" di kota jauh, atmosfer post-storm.
const SMOKE_WISP_DEFS = [
  { pos: [12, 3, -10], height: 4, sway: 0.4 },
  { pos: [-13, 2.5, -8], height: 3.5, sway: 0.3 },
  { pos: [10, 3.2, 11], height: 4.2, sway: 0.5 },
  { pos: [-11, 2.8, 12], height: 3.8, sway: 0.35 },
];
const SmokeWisp = ({ pos, height, sway }) => {
  const matRef = useRef();
  const groupRef = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (matRef.current) {
      matRef.current.opacity = 0.18 + Math.sin(t * 0.4 + pos[0]) * 0.06;
    }
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(t * 0.3 + pos[2]) * sway * 0.1;
    }
  });
  return (
    <group ref={groupRef} position={pos}>
      <mesh position={[0, height / 2, 0]}>
        <planeGeometry args={[2.2, height]} />
        <meshBasicMaterial
          ref={matRef}
          color="#3a2f28"
          transparent
          opacity={0.2}
          depthWrite={false}
          side={2}
        />
      </mesh>
      {/* Lower hot core — sedikit emisi kuning */}
      <mesh position={[0, 0.15, 0.02]}>
        <planeGeometry args={[0.6, 0.35]} />
        <meshBasicMaterial
          color="#a85020"
          transparent
          opacity={0.25}
          depthWrite={false}
          side={2}
        />
      </mesh>
    </group>
  );
};
export const DistantSmokeWisps = () => (
  <>
    {SMOKE_WISP_DEFS.map((s, i) => (
      <SmokeWisp key={`sw-${i}`} {...s} />
    ))}
  </>
);
