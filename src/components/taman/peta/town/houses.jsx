/**
 * Peta — Rumah-rumah yang berdiri lagi, jendelanya mengikuti jam WIB, dan asap cerobongnya.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { Suspense, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAP_THRESHOLDS } from '../constants';
import { useTownHour } from '../dayClock';
import { houseChimneyTop, houseGeometries } from '../../kit/houseKit';
import { ModelBoundary, useBakedModel } from '../BakedModel';
import { getTas, subscribeTas } from '../../cerita/tasPos';
import { RUMAH } from './tataLetak';
import { bangunanLama } from '../linimasa/bahanBangunan';

// ChimneySmoke — vertical wisp smoke rising dari rumah chimneys saat
// restored. Subtle wispy particles. Used buat tiap RestoredHouse
// position dgn small offset.
export const ChimneySmoke = ({ count, golden = 1 }) => {
  const smokeRefs = useRef([]);
  // Siang asap krem pucat; malam menggelap ke ungu kelabu langit, supaya
  // kepulan tidak tampak seperti bola abu-abu terang di langit gelap.
  const smokeColor = useMemo(
    () => new THREE.Color('#3a3644').lerp(new THREE.Color('#d2c6ba'), golden).getStyle(),
    [golden],
  );
  const SMOKE_PER_HOUSE = 3;
  // Asap keluar dari puncak cerobong tiap rumah (kit/houseKit), bukan
  // lagi dari tengah atap: posisi lokal cerobong diputar sesuai rumah.
  const smokes = useMemo(() => {
    const out = [];
    RESTORED_HOUSE_DEFS.forEach((h, hIdx) => {
      const [lx, ly, lz] = houseChimneyTop(h.variant);
      const c = Math.cos(h.rot);
      const s = Math.sin(h.rot);
      const x = h.pos[0] + lx * c + lz * s;
      const z = h.pos[2] - lx * s + lz * c;
      for (let k = 0; k < SMOKE_PER_HOUSE; k += 1) {
        out.push({ x, y: ly, z, houseIdx: hIdx, smokeIdx: k });
      }
    });
    return out;
  }, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < smokeRefs.current.length; i += 1) {
      const m = smokeRefs.current[i];
      const s = smokes[i];
      if (!m || !s) continue;
      const phase = i * 0.4;
      // Siklus naik 0..1: kepulan membesar, hanyut sedikit ke angin, memudar.
      const cycle = (t * 0.25 + phase) % 1;
      m.position.set(s.x + cycle * 0.14, s.y + cycle * 1.1, s.z + cycle * 0.05);
      m.scale.setScalar(0.3 + cycle * 0.75);
      m.material.opacity = 0.42 * (1 - cycle) * Math.min(1, cycle * 6);
    }
  });
  // Only show after m65 (RestoredHouses appear)
  if (count < MAP_THRESHOLDS.r5Restore) return null;
  return (
    <>
      {smokes.map((s, i) => (
        <mesh
          key={`smoke-${i}`}
          ref={(m) => {
            smokeRefs.current[i] = m;
          }}
          position={[s.x, s.y, s.z]}
        >
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshBasicMaterial
            color={smokeColor}
            transparent
            opacity={0.4}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
};

// RestoredHouses — purified counterpart RubbleHouses. Slot persis sama
// (4 rumah di east-side dekat Perpustakaan), tapi udah berdiri lagi:
// dinding plester warm cream, atap terakota miring rapi, pintu kayu
// utuh, jendela bersinar dari dalam (warm interior glow). Tone: "rumah
// kembali dihuni" — masih sederhana, gak mewah, tapi hangat dan hidup.
// RESTORED_HOUSE_DEFS — mirror RUBBLE_HOUSE_DEFS positions setelah
// expansion. Letaknya di tataLetak.js: enam rumah melingkari halaman
// kampung di timur laut, dua di barat.
const RESTORED_HOUSE_DEFS = RUMAH;
// Rumah pulih: badan dan kaca dari kit/houseKit (empat gaya yang sama,
// sekarang dengan atap genteng berundak, bata, rangka kayu dan jendela
// berkusen). Satu geometri per gaya, dipakai ulang semua rumah.
//
// Jendela ikut jam kota (dayClock): siang hangat seperti dulu; senja
// lampu tiap rumah dinyalakan, malam terang (di atas ambang bloom) dan
// padam setelah penghuni terakhirnya tidur (jam tidur warga di
// TownVillagers/ReturningResidents); subuh yang bangun pagi menyalakannya
// lagi. Rumah yang lampunya padam berjendela gelap.
// [nyala senja, padam, nyala subuh, padam subuh] (jam WIB), urut H0–H7.
const HOUSE_LIGHT_HOURS = [
  [17.7, 22.2, 4.3, 6.7], // pelukis, tukang roti (bangun 04.36), anak
  [17.9, 22.0, 5.1, 6.5], // pendongeng, pengetuk pintu
  [18.1, 23.8, 4.9, 6.5], // petani aprikot, penjaga Menara Jam
  [17.8, 22.5, 5.2, 6.4], // tukang kebun, penjaga buku
  [17.6, 21.3, 5.0, 6.4], // penjaga Telaga, pembawa air, anak
  [17.5, 23.6, 4.6, 6.3], // pembuat lentera; gelap sampai suratnya sampai (cerita Tas Pos)
  [18.0, 21.7, 5.4, 6.6], // lansia, warga, anak baru
  [17.7, 22.0, 5.6, 6.6], // pembeli, anak
];
const BENGKEL = 5;
const suratLenteraSampai = () => getTas().sampai.includes('lentera');
const inHours = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
function windowGlow(i, hour, night) {
  const [on, off, dawnOn, dawnOff] = HOUSE_LIGHT_HOURS[i];
  const lit = inHours(hour, on, off) || inHours(hour, dawnOn, dawnOff);
  return lit ? 0.62 + 1.1 * night : 0.62 * (1 - 0.85 * night);
}
const GLASS_DATA = { noBatch: true };
// Badan dimuat lewat Suspense (cadangan kit dulu, lalu GLB): jangan
// digabung StaticBatch supaya pergantiannya tidak meninggalkan salinan.
const BODY_DATA = { noBatch: true };

// Badan rumah versi Blender (scripts/blender/rumah.py): keempat gaya
// dimodel ulang dari bagian sungguhan (genteng satu per satu, usuk,
// talang, rangka kayu, bata, batu sudut, kayu bakar, pagar beranda,
// bugenvil) dengan tapak, bukaan dan puncak cerobong yang sama seperti
// kit, lalu dipanggang ke satu atlas. Badan kit jadi cadangan.
const BakedHouseBody = ({ variant }) => {
  const { geo, map } = useBakedModel('rumah');
  return (
    <mesh geometry={geo[`House${((variant % 4) + 4) % 4}`]} userData={BODY_DATA}>
      <meshStandardMaterial ref={bangunanLama} map={map} roughness={0.86} />
    </mesh>
  );
};

const RestoredHouse = ({ pos, rot, variant, glass }) => {
  const h = houseGeometries(variant);
  const kitBody = (
    <mesh geometry={h.body} userData={BODY_DATA}>
      <meshStandardMaterial vertexColors roughness={0.86} />
    </mesh>
  );
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <ModelBoundary name="Rumah" fallback={kitBody}>
        <Suspense fallback={kitBody}>
          <BakedHouseBody variant={variant} />
        </Suspense>
      </ModelBoundary>
      <mesh geometry={h.glass} material={glass} userData={GLASS_DATA} />
    </group>
  );
};
export const RestoredHouses = ({ night = 0 }) => {
  const hour = useTownHour();
  const terang = useSyncExternalStore(subscribeTas, suratLenteraSampai);
  const glass = useMemo(
    () =>
      RESTORED_HOUSE_DEFS.map(
        () =>
          new THREE.MeshStandardMaterial({
            color: '#f8d098',
            emissive: '#f8d098',
            emissiveIntensity: 0.62,
            roughness: 0.5,
            toneMapped: false,
          }),
      ),
    [],
  );
  useEffect(() => () => glass.forEach((m) => m.dispose()), [glass]);
  useEffect(() => {
    glass.forEach((m, i) => {
      const gelap = i === BENGKEL && !terang;
      m.color.set(gelap ? '#6f6350' : '#f8d098');
      m.emissiveIntensity = gelap ? 0.05 : windowGlow(i, hour, night);
    });
  }, [glass, hour, night, terang]);
  return (
    <>
      {RESTORED_HOUSE_DEFS.map((d, i) => (
        <RestoredHouse key={`rsh-${i}`} {...d} glass={glass[i]} />
      ))}
    </>
  );
};
