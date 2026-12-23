/**
 * KotaHidup: tanda-tanda bahwa kota ini ditinggali.
 *
 *   Kampung      bangku melingkar di pohon, lampion di dahannya, jemuran,
 *                kebun sayur, gapura, petak bunga di sela rumah, ayam.
 *   Taman timur  kebun aprikot kecil dengan tikar piknik (6500).
 *   Pasar        kain menutup dagangan selama kios tutup; lampion
 *                melintang jalan di akhir pekan (Pasar Malam).
 *   Telaga       lentera air di Malam Lentera (Senin–Jumat).
 *
 * Letaknya di tataLetak.js, jadwalnya di ../acara.js, orangnya di
 * TownVillagers.jsx.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending } from 'three';
import { useFrame } from '@react-three/fiber';
import { acaraHariIni, berlangsung, getLentera, kiosBuka } from '../acara';
import { nightOf, useTownHour } from '../dayClock';
import { softGlowTexture } from '../../lorong/glow';
import { disposeSet, festivalBodyMaterial, festivalClothMaterial, festivalGlowMaterial } from './festivalKit';
import { andonMeja, ayam, bangkuLingkar, jamMatahari, gentengYatai, papanAcara, gapura, jemuran, kainPenutup, kebunSayur, lampionPohon, lenteraAir, petakBunga, petiAprikot, taliLampion, tanggaPetik, tikarPiknik } from './kotaHidupKit';
import { buildLeafyForest } from './petaTrees';
import { ACTIVE } from '../wargaRoute';
import { BANGKU_KAMPUNG, GAPURA, JEMURAN, KAMPUNG, KEBUN, LAPAK, PAGAR_BUNGA, PAPAN_ACARA, PETAK_JAM, PETI_TAMAN, POHON_JAM, POHON_TAMAN, TAMAN_JAM, TIKAR, YATAI } from './tataLetak';
import { TreeSet } from './trees';

const DIAM = { noBatch: true };
const HIDUP = { noBatch: true, walkIgnore: true };
const CAHAYA = { noCast: true };

const useSet = (build) => {
  const set = useMemo(() => build(), [build]);
  useEffect(() => () => disposeSet(set), [set]);
  return set;
};
const Benda = ({ geo, pos, rot = 0, data }) => <mesh geometry={geo} material={festivalBodyMaterial()} position={pos} rotation={[0, rot, 0]} userData={data} castShadow receiveShadow />;
const Nyala = ({ geo }) => <mesh geometry={geo} material={festivalGlowMaterial()} userData={CAHAYA} />;

// ------------------------------------------------------------ kampung

const kampungSet = () => {
  const lampion = lampionPohon();
  const jemur = jemuran(JEMURAN.lebar);
  const gerbang = gapura();
  return {
    bangku: bangkuLingkar(BANGKU_KAMPUNG.h),
    lampion: lampion.body,
    lampionGlow: lampion.glow,
    jemur: jemur.body,
    kain: jemur.cloth,
    kebun: kebunSayur(KEBUN.w, KEBUN.d),
    gerbang: gerbang.body,
    gerbangGlow: gerbang.glow,
    bunga0: petakBunga(1),
    bunga1: petakBunga(2),
    bunga2: petakBunga(3),
    bunga3: petakBunga(4),
  };
};
const POHON_KAMPUNG = [KAMPUNG.x, 0, KAMPUNG.z];
const Kampung = () => {
  const s = useSet(kampungSet);
  return (
    <>
      <Benda geo={s.bangku} pos={POHON_KAMPUNG} />
      <group position={POHON_KAMPUNG}>
        <Benda geo={s.lampion} />
        <Nyala geo={s.lampionGlow} />
      </group>
      <group position={JEMURAN.pos} rotation={[0, JEMURAN.rot, 0]}>
        <Benda geo={s.jemur} />
        <mesh geometry={s.kain} material={festivalClothMaterial('plain')} userData={DIAM} castShadow />
      </group>
      <Benda geo={s.kebun} pos={KEBUN.pos} rot={KEBUN.rot} />
      <group position={GAPURA.pos} rotation={[0, GAPURA.rot, 0]}>
        <Benda geo={s.gerbang} />
        <Nyala geo={s.gerbangGlow} />
      </group>
      {PAGAR_BUNGA.map((p, i) => (
        <Benda key={`pb-${i}`} geo={s[`bunga${i}`]} pos={p.pos} rot={p.rot} />
      ))}
    </>
  );
};

// Ayam: berjalan pendek antar titik di halaman, berhenti, mematuk. Tidur
// (tidak tampak) selama malam. [x, z] dari pusat halaman.
const KAWANAN = [
  { warna: '#f2e6d0', skala: 1, titik: [[1.25, 0.35], [1.0, 0.95], [1.4, -0.15], [1.05, -0.8]] },
  { warna: '#a8683c', skala: 1.05, titik: [[-0.35, 1.2], [0.35, 1.3], [-0.95, 1.0], [0.1, 0.95]] },
  { warna: '#e8c04a', skala: 0.52, kecil: true, ikut: 1, geser: [0.14, -0.08] },
  { warna: '#f0cc5c', skala: 0.48, kecil: true, ikut: 1, geser: [-0.1, -0.15] },
  { warna: '#e8c04a', skala: 0.5, kecil: true, ikut: 1, geser: [0.02, -0.21] },
];
const ayamSet = () => Object.fromEntries(KAWANAN.flatMap((A, i) => Object.entries(ayam(A.warna, A.kecil)).map(([k, g]) => [`${k}${i}`, g])));
const Ayam = () => {
  const s = useSet(ayamSet);
  const jam = useTownHour();
  const refs = useRef([]);
  const kepala = useRef([]);
  const sim = useRef(KAWANAN.map((A, i) => ({ x: A.titik?.[0][0] ?? 0, z: A.titik?.[0][1] ?? 1, yaw: i, k: 0, t: i * 1.7, fase: i * 1.3, jalan: 0 })));
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    KAWANAN.forEach((A, i) => {
      const o = refs.current[i];
      if (!o) return;
      const q = sim.current[i];
      q.fase += dt;
      let tx;
      let tz;
      if (A.titik) [tx, tz] = A.titik[q.k];
      else {
        const I = sim.current[A.ikut];
        const c = Math.cos(I.yaw);
        const n = Math.sin(I.yaw);
        tx = I.x + A.geser[0] * c + A.geser[1] * n;
        tz = I.z - A.geser[0] * n + A.geser[1] * c;
      }
      const dx = tx - q.x;
      const dz = tz - q.z;
      const d = Math.hypot(dx, dz);
      const ingin = q.t > 0 || d < 0.02 ? 0 : A.kecil ? Math.min(0.42, d * 3) : 0.2;
      q.jalan += (ingin - q.jalan) * Math.min(1, dt * 6);
      if (q.t > 0) q.t -= dt;
      else if (d < 0.03) {
        q.t = A.kecil ? 0.4 : 5 + ((q.k * 37 + i * 13) % 6);
        if (A.titik) q.k = (q.k + 1) % A.titik.length;
      }
      if (d > 0.02 && ingin > 0) {
        const a = Math.atan2(dx, dz);
        q.yaw += Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)) * Math.min(1, dt * 5);
        const m = Math.min(d, q.jalan * dt);
        q.x += (dx / d) * m;
        q.z += (dz / d) * m;
      }
      // Tidak menembus kaki orang: menyingkir ke samping.
      for (const p of ACTIVE.values()) {
        const ox = KAMPUNG.x + q.x - p.x;
        const oz = KAMPUNG.z + q.z - p.z;
        const jarak = Math.hypot(ox, oz);
        const perlu = A.kecil ? 0.17 : 0.24;
        if (jarak < perlu && jarak > 1e-3) {
          const dorong = Math.min(perlu - jarak, 0.6 * dt);
          q.x += (ox / jarak) * dorong;
          q.z += (oz / jarak) * dorong;
        }
      }
      const gerak = Math.min(1, q.jalan / 0.15);
      o.position.set(KAMPUNG.x + q.x, 0.004 + Math.abs(Math.sin(q.fase * 11)) * 0.006 * gerak, KAMPUNG.z + q.z);
      o.rotation.set(0, q.yaw, Math.sin(q.fase * 11) * 0.06 * gerak);
      const h = kepala.current[i];
      if (h) {
        // Diam: dua-tiga patukan lalu menengok; jalan: kepala maju-mundur.
        const c = (q.fase * 0.42 + i * 0.37) % 1;
        const patuk = c < 0.5 ? Math.max(0, Math.sin(c * Math.PI * 12)) ** 0.7 * Math.sin(c * Math.PI * 2) : 0;
        h.rotation.x = patuk * 1.75 * (1 - gerak);
        h.rotation.y = c > 0.55 ? Math.sin((c - 0.55) * 14) * 0.5 * (1 - gerak) : 0;
        h.position.z = 0.04 + Math.sin(q.fase * 11) * 0.008 * gerak;
      }
    });
  });
  if (jam < 5.6 || jam > 18.2) return null;
  return KAWANAN.map((A, i) => (
    <group key={`ayam-${i}`} ref={(o) => (refs.current[i] = o)} scale={A.skala} userData={HIDUP}>
      <mesh geometry={s[`badan${i}`]} material={festivalBodyMaterial()} userData={HIDUP} castShadow />
      <group ref={(o) => (kepala.current[i] = o)} position={[0, 0.1, 0.04]}>
        <mesh geometry={s[`kepala${i}`]} material={festivalBodyMaterial()} userData={HIDUP} castShadow />
      </group>
    </group>
  ));
};

// ------------------------------------------------------------ taman timur

const pohonTaman = () => buildLeafyForest(POHON_TAMAN);
const tamanSet = () => ({ tikar: tikarPiknik(TIKAR.w, TIKAR.d), tangga: tanggaPetik() });
const TamanTimur = () => {
  const s = useSet(tamanSet);
  const [px, , pz] = POHON_TAMAN[0].pos;
  return (
    <>
      <TreeSet build={pohonTaman} />
      <Benda geo={s.tikar} pos={TIKAR.pos} rot={TIKAR.rot} />
      <Benda geo={s.tangga} pos={[px - 0.1, 0, pz + 0.05]} rot={-0.9} />
      {PETI_TAMAN.map((p, i) => (
        <Benda key={`pt-${i}`} geo={petiAprikot(p.fill)} pos={p.pos} rot={p.rot} />
      ))}
    </>
  );
};

// ------------------------------------------------------------ taman jam matahari

const pohonJam = () => buildLeafyForest(POHON_JAM);
const LENTERA_JAM = [[-0.62, -1.1], [0.62, -1.1]];
const jamSet = () => ({ jam: jamMatahari(), ...andonMeja(), ...Object.fromEntries(PETAK_JAM.map((_, i) => [`petak${i}`, petakBunga(11 + i)])) });
/** Di balik Menara Jam: jam tertua di kota, dikelilingi bunga, menghadap laut. */
const TamanJam = () => {
  const s = useSet(jamSet);
  return (
    <>
      <TreeSet build={pohonJam} />
      <Benda geo={s.jam} pos={[TAMAN_JAM.x, 0, TAMAN_JAM.z]} />
      {LENTERA_JAM.map(([x, z]) => (
        <group key={x} position={[TAMAN_JAM.x + x, 0, TAMAN_JAM.z + z]} scale={1.5}>
          <Benda geo={s.body} />
          <Nyala geo={s.glow} />
        </group>
      ))}
      {PETAK_JAM.map((p, i) => (
        <Benda key={`pj-${i}`} geo={s[`petak${i}`]} pos={p.pos} rot={p.rot} />
      ))}
    </>
  );
};

// ------------------------------------------------------------ pasar

const BELANG = [['#f2e6cc', '#c8553f'], ['#f2e6cc', '#4f74a0'], ['#f2e6cc', '#d89a3e'], ['#f2e6cc', '#5f9078'], ['#f2e6cc', '#c8553f']];
const penutupSet = () =>
  Object.fromEntries(
    LAPAK.map((L, i) => {
      const [hex, belang] = BELANG[i];
      return [`l${i}`, L.kind === undefined ? kainPenutup(0.92, { hex, belang }) : kainPenutup(1.08, { y0: 0.41, y1: 0.66, z0: -0.18, z1: 0.3, drop: 0.12, hex, belang })];
    }),
  );
const andonSet = () => andonMeja();
const TALI_Z = [4.4, 5.6, 6.78];
const pasarSet = () => {
  const t = taliLampion();
  return { body: t.body, glow: t.glow };
};
const papanSet = () => ({ papan: papanAcara(), genteng: gentengYatai() });
const LampionPasar = () => {
  const s = useSet(pasarSet);
  return TALI_Z.map((z) => (
    <group key={`tl-${z}`} position={[0, 0, z]}>
      <Benda geo={s.body} data={DIAM} />
      <mesh geometry={s.glow} material={festivalGlowMaterial()} userData={DIAM} />
    </group>
  ));
};
const Pasar = () => {
  const jam = useTownHour();
  const s = useSet(penutupSet);
  const p = useSet(papanSet);
  const andon = useSet(andonSet);
  return (
    <>
      <Benda geo={p.papan} pos={PAPAN_ACARA.pos} rot={PAPAN_ACARA.rot} />
      {YATAI.map((y, i) => (
        <Benda key={`genteng-${i}`} geo={p.genteng} pos={y.pos} rot={y.rot} />
      ))}
      {!kiosBuka(jam) &&
        LAPAK.map((L, i) => (
          <group key={`tutup-${i}`} position={L.pos} rotation={[0, L.rot, 0]}>
            <mesh geometry={s[`l${i}`]} material={festivalKain()} userData={DIAM} castShadow receiveShadow />
            <group position={L.kind === undefined ? [i % 2 ? 0.22 : -0.22, 0.612, 0.1] : [i % 2 ? 0.26 : -0.26, 0.652, 0]} rotation={[0, 0.3, 0]}>
              <mesh geometry={andon.body} material={festivalBodyMaterial()} userData={DIAM} />
              <mesh geometry={andon.glow} material={festivalGlowMaterial()} userData={DIAM} />
            </group>
          </group>
        ))}
      {acaraHariIni().id === 'pasar' && <LampionPasar />}
    </>
  );
};
// Kain dilihat dari dua sisi; memakai material kain tanpa goyangan.
let kain = null;
function festivalKain() {
  if (!kain) {
    kain = festivalBodyMaterial().clone();
    kain.side = 2;
  }
  return kain;
}

// ------------------------------------------------------------ malam lentera

const TELAGA = [-7, -1];
const N = 13;
const LEPAS = 5; // lentera yang dilepas pengunjung
const KERTAS = ['#f0a850', '#e8804c', '#e88a80', '#f2c070'];
const lenteraSet = () => Object.fromEntries(KERTAS.flatMap((k, i) => Object.entries(lenteraAir(k)).map(([n, g]) => [`${n}${i}`, g])));
/** Lentera berputar pelan mengikuti arus; yang baru meluncur dari tepi timur. */
const MalamLentera = () => {
  const s = useSet(lenteraSet);
  const refs = useRef([]);
  const lepas = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const n = getLentera();
    while (lepas.current.length < n) lepas.current.push(t);
    refs.current.forEach((o, i) => {
      if (!o) return;
      const tamu = i >= N;
      // Slot tamu dipakai bergantian; yang terbaru menggantikan yang terlama.
      let mulai = 0;
      if (tamu) {
        const j = i - N;
        const ke = Math.floor((n - 1 - j) / LEPAS) * LEPAS + j;
        o.visible = n > j;
        if (!o.visible) return;
        mulai = lepas.current[ke];
      }
      const k = tamu ? Math.min(1, (t - mulai) / 14) : 1;
      const halus = k * k * (3 - 2 * k);
      const cincin = i % 2 ? 1.12 : 0.66;
      const r = 1.3 + (cincin - 1.3) * halus + Math.sin(t * 0.21 + i) * 0.03;
      const a = (tamu ? 0.75 + (t - mulai) * 0.028 : (i / N) * Math.PI * 2 + t * 0.022) + (tamu ? (i - N) * 0.07 : 0);
      o.position.set(TELAGA[0] + Math.cos(a) * r, 0.325 + Math.sin(t * 1.1 + i * 1.7) * 0.007, TELAGA[1] + Math.sin(a) * r);
      o.rotation.set(Math.sin(t * 0.9 + i) * 0.03, a * 0.6 + i, Math.cos(t * 0.8 + i * 2) * 0.03);
    });
  });
  return Array.from({ length: N + LEPAS }, (_, i) => (
    <group key={`la-${i}`} ref={(o) => (refs.current[i] = o)} userData={HIDUP}>
      <mesh geometry={s[`body${i % 4}`]} material={festivalBodyMaterial()} userData={HIDUP} />
      <mesh geometry={s[`glow${i % 4}`]} material={festivalGlowMaterial()} userData={HIDUP} />
    </group>
  ));
};
const Acara = () => {
  const jam = useTownHour();
  return berlangsung('lentera', jam) ? <MalamLentera /> : null;
};

// ------------------------------------------------------------ cahaya di tanah

// Genangan cahaya hangat di bawah lampion: bidang aditif, tanpa lampu baru.
// [x, z, jari-jari, kuat]
const GENANGAN = [
  [KAMPUNG.x, KAMPUNG.z, 2.3, 0.5],
  [GAPURA.pos[0], GAPURA.pos[2], 1.25, 0.45],
  [TAMAN_JAM.x, TAMAN_JAM.z - 0.3, 1.9, 0.55],
];
const GENANGAN_PASAR = TALI_Z.map((z) => [0, z, 1.7, 0.5]);
// Cahaya lentera meja jatuh ke jalan di depan kios yang tutup.
const GENANGAN_KIOS = LAPAK.map((L) => [L.pos[0] * 0.62, L.pos[2], 1.05, 0.55]);
const CahayaTanah = () => {
  const jam = useTownHour();
  const malam = nightOf(jam);
  if (malam < 0.05) return null;
  const titik = [...GENANGAN, ...(acaraHariIni().id === 'pasar' ? GENANGAN_PASAR : []), ...(kiosBuka(jam) ? [] : GENANGAN_KIOS)];
  return titik.map(([x, z, r, k]) => (
    <mesh key={`${x},${z}`} position={[x, 0.034, z]} rotation={[-Math.PI / 2, 0, 0]} userData={HIDUP} renderOrder={2}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={softGlowTexture()} color="#ff9d4a" transparent opacity={k * malam} blending={AdditiveBlending} depthWrite={false} fog={false} />
    </mesh>
  ));
};

export default function KotaHidup({ count = 0 }) {
  if (count < 5000) return null;
  return (
    <>
      <Kampung />
      <CahayaTanah />
      {count >= 6000 && <Ayam />}
      {count >= 6500 && (
        <>
          <TamanTimur />
          <TamanJam />
          <Pasar />
          <Acara />
        </>
      )}
    </>
  );
}
