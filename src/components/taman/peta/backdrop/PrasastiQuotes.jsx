/**
 * Peta — Tiga fragmen prasasti yang tersebar di Peta.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useContext, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { PetaWalkContext } from '../walk/context';

// PrasastiQuote — 1 baris puisi pendek floating di lokasi tertentu,
// kerasa kayak prasasti weathered. Pakai Html drei dgn distanceFactor
// + occlude false. Subtle italic, warna faded supaya ngebaur ambient
// scene (bukan teriak attention). 3 spot scattered per worldbuilding
// fragmen — fans nemuin saat orbit kamera.
// Mode jalan kaki: tulisan berukuran tetap dan baru terbaca saat kamu
// lewat di dekatnya (≤ ±4 unit), bukan melayang besar dari jauh.
const PrasastiQuote = ({ pos, text }) => {
  const walking = useContext(PetaWalkContext);
  const textRef = useRef(null);
  const fadeRef = useRef(1);
  useFrame(({ camera }, dt) => {
    const el = textRef.current;
    if (!el) return;
    let want = 1;
    if (walking) {
      const d = Math.hypot(pos[0] - camera.position.x, pos[2] - camera.position.z);
      want = d < 3.2 ? 1 : d > 4.2 ? 0 : 4.2 - d;
    }
    const prev = fadeRef.current;
    const f = prev + (want - prev) * Math.min(1, dt * 5);
    if (Math.abs(f - prev) > 0.001 || (want !== prev && Math.abs(want - f) < 0.001)) {
      fadeRef.current = Math.abs(want - f) < 0.001 ? want : f;
      el.style.opacity = String(fadeRef.current);
    }
  });
  return (
    <Html
      position={pos}
      center
      distanceFactor={walking ? undefined : 11}
      occlude={false}
      style={{ pointerEvents: 'none' }}
    >
      <div
        ref={textRef}
        className={`${
          walking ? 'text-[#fff4e0]/85 text-sm' : 'text-white/40 text-xs sm:text-[11px]'
        } tracking-wide whitespace-nowrap select-none`}
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
          textShadow: '0 1px 3px rgba(0,0,0,0.6)',
        }}
      >
        — {text} —
      </div>
    </Html>
  );
};
export const PrasastiQuotes = () => (
  <>
    {/* Dekat gerbang (south, [0,0,8]) — di samping kiri jalan */}
    <PrasastiQuote
      pos={[3.5, 0.4, 9]}
      text="Apa yang dibangun dari cinta, gak hilang"
    />
    {/* Dekat center tree — di samping kanan, slightly elevated */}
    <PrasastiQuote
      pos={[2.2, 0.4, -1.8]}
      text="Yang setia, ditunggu kembalinya"
    />
    {/* Dekat telaga (west, [-7,0,-1]) — antara center dan telaga */}
    <PrasastiQuote
      pos={[-4.5, 0.4, 1.5]}
      text="Setiap teratai, satu doa yang gak dilupakan"
    />
  </>
);
