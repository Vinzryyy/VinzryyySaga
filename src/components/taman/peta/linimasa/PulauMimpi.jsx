/**
 * Adegan "Giliran Mengajari" di Pulau Mimpi (jejakMimpi.js): lantai latihan
 * terbuka, permainan memberi contoh, dan senja saat semua menari di sekeliling
 * selendang. Murid-muridnya digambar WargaPulau.jsx (muridMimpi.js).
 */
import React, { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { roundedBox } from '../../kit/geometry';
import { kabari } from '../walk/jelajah';
import { JamCerita, Pendar, Penuntun, SOFT, detak, useCerita } from './ceritaBersama';
import { BABAK_MIMPI, LANGKAH_MIMPI, LANTAI_MIMPI, contohkan, getMimpi, lewatMimpi, pusatUbinMimpi, sampaiMimpi, senjaMimpi, setMimpi, subscribeMimpi, tempatMurid, telapakMimpi, ubinMimpiDi } from './jejakMimpi';
import { LANGKAH_SENJA, getSenja, subscribeSenja } from './jejakSenja';
import { setLangit } from './jejakLangit';
import { NADA_UBIN, aba, beriAba } from './jejakTunas';
import { ISLAND_BY_ID } from './layout';
import { catatBekas, lupakanBekas } from './muridMimpi';
import { HujanKertas } from './PulauTunas';
import { TARI_MIMPI } from './tariMimpi';

const I = ISLAND_BY_ID.mimpi;
const L = LANTAI_MIMPI;
const KETUK = 620;

// ------------------------------------------------------------ lantai latihan

const PAD_GEO = roundedBox(L.s - 0.035, 0.05, L.s - 0.035, 0.03, 3, 1, 1);
const WARNA = ['#ff7f9c', '#ffc252', '#74c7ff', '#b78cff'].map((w) => new THREE.Color(w));
const GELAP = new THREE.Color('#5b5060');
const TEPI = L.s + 0.2;
const TIANG = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (TEPI + 0.02), b * (TEPI + 0.02)]);
const T_TIANG = 1.5;
/** Lampu untai dari tiang ke tiang, melengkung; sisi masuk (utara-selatan) tetap terbuka di bawahnya. */
const BOHLAM = TIANG.flatMap(([ax, az], k) => {
  const [bx, bz] = TIANG[(k + 1) % 4];
  return Array.from({ length: 7 }, (_, i) => {
    const u = (i + 0.5) / 7;
    return [L.x + ax + (bx - ax) * u, T_TIANG - 0.03 - 0.62 * u * (1 - u), L.z + az + (bz - az) * u];
  });
});
function panggungKayu() {
  const B = [];
  const cat = (g, hex, k = 1) => {
    const n = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(hex).multiplyScalar(k);
    n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n.attributes.position.count }, () => c.toArray()).flat(), 3));
    n.deleteAttribute('uv');
    B.push(n);
  };
  const n = 12;
  for (let i = 0; i < n; i++) cat(new THREE.BoxGeometry((2 * TEPI) / n - 0.008, 0.03, 2 * TEPI).translate(-TEPI + ((2 * TEPI) * (i + 0.5)) / n, 0.004, 0), '#a9794b', 0.85 + 0.25 * ((i * 0.618) % 1));
  TIANG.forEach(([x, z], k) => {
    cat(new THREE.CylinderGeometry(0.018, 0.024, T_TIANG, 8).translate(x, T_TIANG / 2, z), '#6b4a30');
    cat(new THREE.SphereGeometry(0.032, 10, 8).translate(x, T_TIANG + 0.01, z), '#d9a441');
    const [bx, bz] = TIANG[(k + 1) % 4];
    const kawat = [0, 0.25, 0.5, 0.75, 1].map((u) => new THREE.Vector3(x + (bx - x) * u, T_TIANG - 0.62 * u * (1 - u), z + (bz - z) * u));
    cat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kawat), 16, 0.004, 4), '#2b2622');
  });
  const g = mergeGeometries(B);
  B.forEach((q) => q.dispose());
  return g;
}

function LantaiMimpi({ play, dekat }) {
  const [kayu, kayuMat, mats] = useMemo(
    () => [panggungKayu(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), WARNA.map(() => new THREE.MeshStandardMaterial({ color: GELAP, roughness: 0.4 }))],
    [],
  );
  useEffect(() => () => {
    kayu.dispose();
    kayuMat.dispose();
    mats.forEach((m) => m.dispose());
  }, [kayu, kayuMat, mats]);
  const kilat = useRef([0, 0, 0, 0]);
  const terang = useRef(new Float32Array(BOHLAM.length));
  const titik = useMemo(() => BOHLAM.map((p) => ({ p, w: '#ffcf8a', u: 0.2 })), []);
  const timer = useRef([]);
  const st = useRef({ pad: null, jeda: 0 });
  useEffect(() => () => {
    timer.current.forEach(clearTimeout);
    setMimpi({ fase: 'diam', pola: [] });
  }, []);
  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    const M = getMimpi();
    const p = camera.position;
    const nyala = (i, k) => {
      kilat.current[i] = k;
      play('angklung', L.x, 0.4, L.z, NADA_UBIN[i]);
    };
    const main = dekat && lewatMimpi('latihan', M) && M.babak < BABAK_MIMPI && !M.usai;
    if (main) {
      const di = p.y < 1.5 && Math.hypot(p.x - L.x, p.z - L.z) < 2.6;
      if (!di && M.fase === 'contoh') setMimpi({ fase: 'diam', pola: [] });
      if (di && M.fase === 'diam') {
        s.jeda -= dt;
        if (s.jeda <= 0) {
          setMimpi({ fase: 'contoh', pola: [] });
          s.pad = null;
        }
      }
      const pad = di ? ubinMimpiDi(p.x, p.z) : null;
      if (pad !== s.pad) {
        s.pad = pad;
        const h = contohkan(pad);
        if (h) nyala(pad, 1.4);
        if (h === 'penuh') {
          const { pola, babak } = getMimpi();
          timer.current = pola.map((q, k) =>
            setTimeout(() => {
              // Babak pertama: gerakan ketiga masih meleset ke ubin sebelah.
              const salah = babak === 0 && k === 2;
              const u = salah ? q ^ 1 : q;
              kilat.current[u] = 1;
              beriAba(u, false);
              play(salah ? 'kendang' : 'angklung', L.x, 0.4, L.z - 1, salah ? 'dut' : NADA_UBIN[q], 0.8);
            }, 700 + k * KETUK),
          );
          timer.current.push(
            setTimeout(() => {
              const n = babak + 1;
              setMimpi({ babak: n, fase: 'diam', pola: [] });
              s.jeda = 1.4;
              if (n > 1) aba.girang = performance.now();
              if (n === BABAK_MIMPI) {
                play('gong', L.x, 1, L.z, 'gong', 0.8);
                kabari('Mereka sudah hafal', 'Antar mereka ke tepi panggung di selatan.');
              } else kabari(`${n} dari ${BABAK_MIMPI} gerakan dikuasai`, n === 1 ? 'Satu langkah masih meleset. Beri contoh lagi, pelan saja.' : 'Kali ini semuanya kena. Satu contoh lagi.');
            }, 700 + pola.length * KETUK + 500),
          );
        }
      }
    }
    const G = getMimpi();
    const t = detak(clock);
    mats.forEach((m, i) => {
      kilat.current[i] = Math.max(0, kilat.current[i] - dt * 1.8);
      const ajak = G.fase === 'contoh' && s.pad !== i ? 0.16 + 0.1 * Math.sin(t * 3 + i * 1.57) : 0;
      const k = Math.min(1.4, G.babak >= BABAK_MIMPI ? 0.45 : Math.max(0.08, kilat.current[i], ajak));
      m.color.copy(GELAP).lerp(WARNA[i], Math.min(1, 0.25 + k));
      m.emissive.copy(WARNA[i]);
      m.emissiveIntensity = 1.5 * k;
    });
    for (let i = 0; i < BOHLAM.length; i++) {
      const mau = i % BABAK_MIMPI < G.babak ? 0.75 + 0.15 * Math.sin(t * 2 + i) : 0.12;
      terang.current[i] += (mau - terang.current[i]) * Math.min(1, dt * 4);
    }
  });
  return (
    <>
      <mesh geometry={kayu} material={kayuMat} position={[L.x, 0, L.z]} castShadow receiveShadow userData={{ walkIgnore: true }} />
      {mats.map((m, i) => {
        const [x, z] = pusatUbinMimpi(i);
        return <mesh key={i} geometry={PAD_GEO} material={m} position={[x, 0.02, z]} receiveShadow userData={{ walkIgnore: true, noCast: true }} />;
      })}
      {dekat && <Pendar titik={titik} terang={terang} />}
    </>
  );
}

// ------------------------------------------------------------ cerita

const pusat = { x: I.x, z: I.z };
const sekelilingKain = (rnd) => {
  const a = rnd() * 6.283;
  const r = 0.4 + rnd() * 1.9;
  return [TARI_MIMPI.x + Math.cos(a) * r, TARI_MIMPI.z + Math.sin(a) * r];
};
const bukanSenja = (h) => h < 17.2 || h > 18.3;
/** Cerita Senja sedang berjalan: penuntun Mimpi menunggu, supaya tidak ada dua tujuan. */
const senjaJalan = (s) => s.at >= 0 && s.at < LANGKAH_SENJA.length - 1;
export function CeritaMimpi() {
  const S = useSyncExternalStore(subscribeMimpi, getMimpi);
  const senja = useSyncExternalStore(subscribeSenja, getSenja);
  const telapak = useMemo(() => telapakMimpi(), []);
  const [dekat, play] = useCerita({
    id: 'mimpi', pusat, jauh: 13.5, langkah: LANGKAH_MIMPI, get: getMimpi, set: setMimpi, sampai: sampaiMimpi,
    boleh: () => !senjaJalan(getSenja()),
    tiap(x, y, z) {
      if (['bangku', 'menari'].includes(tempatMurid())) lupakanBekas();
      else catatBekas(x, z);
    },
    tiba(T, bunyi) {
      if (T.id === 'tiba') setLangit({ usai: true, teks: null });
      if (T.id === 'kenal') {
        bunyi('angklung', T.x, 0.5, T.z, 523);
        setTimeout(() => kabari('Tiga murid ikut bersamamu', 'Berjalanlah duluan, mereka menyusul.'), 2600);
      }
      if (T.id === 'latihan') setTimeout(() => kabari('Beri contoh', 'Injak empat ubin, urutannya bebas.'), 2600);
      if (T.id === 'panggung' || T.id === 'menari') bunyi('gong', T.x, 1, T.z, 'gong', 0.8);
    },
  });
  const menari = senjaMimpi(S);
  return (
    <group userData={SOFT}>
      <LantaiMimpi play={play} dekat={dekat} />
      {dekat && (
        <>
          {!senjaJalan(senja) && <Penuntun at={S.at} langkah={LANGKAH_MIMPI} telapak={telapak} tutup={lewatMimpi('latihan', S) && S.babak < BABAK_MIMPI} />}
          <HujanKertas aktif={menari} tempat={sekelilingKain} tunda={1500} />
          <JamCerita aktif={menari && senja.at < 0} jam={17.75} perlu={bukanSenja} set={setMimpi} />
        </>
      )}
    </group>
  );
}
