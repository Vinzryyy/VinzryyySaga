/**
 * ArmeniacaTown: ruang dalam Gedung Teater di Pulau Tunas, untuk malam debut
 * Eli (16 Desember 2018). Pengunjung mulai dari balik tirai: berdiri di tanda,
 * tirai terbuka, lightstick menyala, lalu mengikuti lampu sorot (debut.js).
 * Bisa juga menontonnya dari kursi. Di akhir ia mengambil satu cahaya
 * lightstick (linimasa/konser.js) dan bebas berkeliling. Scene dan ukurannya di components/taman/teater/.
 */
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import { playSfx } from '../lib/townSfx';
import { playTrainSfx } from '../lib/trainSfx';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import AmbientAudio from '../components/taman/AmbientAudio';
import TownPageFade from '../components/taman/TownPageFade';
import useRoomScrollLock from '../components/taman/useRoomScrollLock';
import { useIsTouchDevice } from '../components/taman/r4/utils';
import HitungKelopak from '../components/taman/kit/HitungKelopak';
import RacikDulu from '../components/taman/kit/RacikDulu';
import { NADA_KELOPAK, ambilKelopak, jumlahKelopak, kabarKelopakBaru, totalKelopak } from '../components/taman/kit/kelopakRuang';
import { titikAwal } from '../components/taman/kit/KameraTitik';
import { MobileFPVControls } from '../components/taman/r1/ui';
import { CAHAYA_TEATER, ambilCahaya, kabarCahaya } from '../components/taman/peta/linimasa/konser';
import { getKisahRead } from '../components/taman/peta/linimasa/kisahRead';
import TeaterScene, { jumlahPenonton, pilihPenonton, waktuAwal } from '../components/taman/teater/TeaterScene';
import { LANGKAH, WAKTU_DEBUT, PUNCAK } from '../components/taman/teater/debut';
import { KURSI, WAKTU } from '../components/taman/teater/layout';

const SERIF = '"Fraunces Variable", serif';
const TOMBOL = 'pointer-events-auto rounded-full px-5 py-2.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60';
const UTAMA = `${TOMBOL} bg-[#ffd9e2] text-[#3a1420] font-medium hover:bg-white`;
const HALUS = `${TOMBOL} border border-white/25 bg-black/45 text-white/85 hover:bg-white/10`;

export default function TamanTeaterPage() {
  const isMobile = useIsTouchDevice();
  const rootRef = useRef(null);
  useRoomScrollLock(rootRef);
  const joystickRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  const [mode, setMode] = useState('panggung');
  const [tirai, setTirai] = useState(false); // layar gelap saat berpindah sisi
  const [langkah, setLangkah] = useState(0);
  const panahRef = useRef(null);
  const waktu = useRef(null);
  waktu.current ??= waktuAwal('panggung');
  const dudukRef = useRef(titikAwal());
  // jelajah → (tonton | siap → tari → puncak) → ambil → bebas
  const [tahap, setTahap] = useState('jelajah');
  const [teks, setTeks] = useState(null);
  const [kabar, setKabar] = useState(null);
  const [hover, setHover] = useState(false);
  const [titik, setTitik] = useState(false);

  useEffect(() => {
    if (import.meta.env.DEV) window.__teater = { waktu, dudukRef };
    return () => {
      delete window.__teater;
    };
  }, []);
  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hover, tahap]);
  useEffect(() => {
    if (!kabar) return undefined;
    const t = setTimeout(() => setKabar(null), 7000);
    return () => clearTimeout(t);
  }, [kabar]);

  const duduk = useCallback((kursi) => {
    if (waktu.current.mode !== 'kursi' || waktu.current.t >= 0) return;
    Object.assign(dudukRef.current, { aktif: true, titik: { x: kursi.x, y: kursi.y, z: kursi.z - 0.02 }, off: null });
    waktu.current.t = 0;
    playSfx('lonceng');
    setTahap('tonton');
  }, []);
  /** Tombol: kursi kosong terbaik di dekat lorong, baris kedua. */
  const dudukSaja = useCallback(() => {
    const isi = new Set(pilihPenonton(jumlahPenonton(isMobile)));
    duduk(KURSI.find((k, i) => k.baris === 2 && Math.abs(k.x) < 1.3 && !isi.has(i)));
  }, [duduk, isMobile]);
  const lewati = () => {
    const w = waktu.current;
    if (w.mode === 'kursi') w.t = WAKTU.selesai;
    else if (tahap === 'siap') w.t = WAKTU_DEBUT.tari;
    else {
      w.langkah = LANGKAH.length;
      w.tp = Math.max(w.tp, PUNCAK.akhir);
    }
  };
  const onDebut = useCallback((t, n = 0) => {
    setLangkah(n);
    setTahap(t === 'mulai' ? 'siap' : t);
    if (t === 'mulai') playSfx('lonceng');
  }, []);
  /** Pindah sisi (panggung ↔ kursi) di balik layar gelap; adegannya mulai dari awal. */
  const pindahRef = useRef(0);
  useEffect(() => () => clearTimeout(pindahRef.current), []);
  const pindah = useCallback((ke) => {
    clearTimeout(pindahRef.current);
    setTirai(true);
    pindahRef.current = setTimeout(() => {
      waktu.current = waktuAwal(ke);
      dudukRef.current = titikAwal();
      setMode(ke);
      setTahap('jelajah');
      setLangkah(0);
      setTeks(null);
      setTitik(false);
      pindahRef.current = setTimeout(() => setTirai(false), 350);
    }, 450);
  }, []);
  const selesai = useCallback(() => setTahap('ambil'), []);
  const berdiri = () => {
    if (ambilCahaya(CAHAYA_TEATER)) setKabar(kabarCahaya(CAHAYA_TEATER));
    playSfx('chime');
    waktu.current.selesai = true;
    dudukRef.current.aktif = false;
    setTahap('bebas');
  };
  const diTitik = useCallback((di) => {
    setTitik(di);
    if (di) playSfx('chime');
  }, []);

  useEffect(() => {
    if (tahap !== 'jelajah') return undefined;
    const onKey = (e) => {
      if (mode === 'kursi' && e.code === 'KeyE' && !e.repeat && !e.metaKey && !e.ctrlKey) dudukSaja();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tahap, dudukSaja, mode]);

  const berjalan = tahap === 'jelajah' || tahap === 'bebas' || tahap === 'tari';
  const sentuhAktif = (mode === 'kursi' && tahap === 'jelajah') || tahap === 'bebas';
  const sentuhRef = useRef({});
  /** Kelopak sampai di tangan; true bila kelimanya baru lengkap. */
  const onKelopak = useCallback((id) => {
    if (!ambilKelopak('teater', id)) return false;
    const n = jumlahKelopak('teater');
    playTrainSfx('angklung', 0.9, 0, NADA_KELOPAK[n - 1]);
    setKabar(kabarKelopakBaru('teater', id));
    if (n < totalKelopak('teater')) return false;
    playSfx('chime');
    return true;
  }, []);
  const lengkap = jumlahKelopak('teater') === totalKelopak('teater');
  const petunjuk =
    tahap === 'jelajah' && mode === 'panggung'
      ? `Di balik tirai. Penontonnya baru berupa suara. ${isMobile ? 'Geser joystick, lalu berdiri' : 'Jalan dengan WASD, lalu berdiri'} di tanda silang yang menyala.`
      : tahap === 'tari'
        ? `Langkah dari lantai latihan. Ikuti lampu sorotnya: ${langkah} dari ${LANGKAH.length}.`
        : tahap === 'jelajah'
      ? isMobile ? 'Ketuk kursi kosong untuk duduk. Benda lain juga boleh diketuk.' : `WASD untuk berjalan, seret untuk melihat.${lengkap ? '' : ' Klik benda di sekitarmu, siapa tahu ada kelopaknya.'} Klik kursi kosong atau tekan E untuk duduk.`
      : tahap === 'bebas' && !titik ? 'Panggungnya boleh dinaiki. Tangganya di kiri dan kanan.' : null;

  return (
    <>
      <Seo {...PAGES.townTeater} />
      <div ref={rootRef} className="relative h-[100dvh] w-full select-none overflow-hidden bg-[#0d090b]">
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm text-white/50">Membuka pintu teater...</div>}>
          <Canvas camera={{ fov: 60, near: 0.05, far: 60, position: [0, 2.5, 8.1] }} dpr={isMobile ? [1, 1.5] : [1, 2]} gl={{ antialias: false, powerPreference: 'high-performance' }}>
            <RacikDulu teks="Membuka pintu teater..." kelas="bg-[#0d090b]" />
            <TeaterScene
              isMobile={isMobile}
              mode={mode}
              waktu={waktu}
              panahRef={panahRef}
              dudukRef={dudukRef}
              viewMode={isMobile && berjalan ? 'fpv' : 'look'}
              joystickRef={joystickRef}
              lookRef={lookRef}
              onKursi={duduk}
              onHover={setHover}
              onTeks={setTeks}
              onSelesai={selesai}
              onTitik={diTitik}
              onDebut={onDebut}
              sentuh={{ aktif: sentuhAktif, sentuhRef, onHover: setHover, onKelopak }}
            />
            <EffectComposer multisampling={4}>
              {!isMobile && <N8AO halfRes aoRadius={0.8} distanceFalloff={1} intensity={1.6} color="#140a0c" />}
              <Bloom intensity={0.55} luminanceThreshold={0.92} luminanceSmoothing={0.25} mipmapBlur />
              <ToneMapping mode={ToneMappingMode.AGX} />
              <Vignette eskil={false} offset={0.3} darkness={0.5} />
            </EffectComposer>
          </Canvas>
        </Suspense>

        {isMobile && berjalan && <MobileFPVControls joystickRef={joystickRef} lookRef={lookRef} raised />}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between px-4 pt-20 md:px-6 md:pt-24">
          <Link to="/armeniacaTown/peta" className="pointer-events-auto rounded-full bg-black/40 px-4 py-2 text-xs text-white/80 transition hover:bg-black/60 hover:text-white">
            Kembali ke Pulau Tunas
          </Link>
          <div className="text-right">
            <p className={`text-sm text-white/80 transition-opacity duration-700 ${berjalan ? 'opacity-100' : 'opacity-0'}`} style={{ fontFamily: SERIF }}>
              Gedung Teater
            </p>
            <HitungKelopak ruang="teater" tampil={sentuhAktif} />
          </div>
        </div>

        <style>{'@keyframes teaterMuncul{from{opacity:0}to{opacity:1}}'}</style>
        {petunjuk && isMobile && <p className="pointer-events-none absolute inset-x-0 top-44 z-20 px-6 text-center text-sm text-white/85 landscape:bottom-[4.4rem] landscape:top-auto landscape:px-40 [text-shadow:0_1px_8px_#000]">{petunjuk}</p>}
        {kabar && isMobile && (
          <div role="status" className="pointer-events-none absolute inset-x-6 top-60 z-20 rounded-2xl landscape:inset-x-[30%] landscape:top-20 bg-black/60 px-5 py-3 text-center text-white">
            <p className="text-base" style={{ fontFamily: SERIF }}>{kabar[0]}</p>
            <p className="text-sm text-white/75">{kabar[1]}</p>
          </div>
        )}
        {/* Kalimat adegan */}
        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[27%] z-20 flex justify-center px-6 md:bottom-[17%]">
          {teks && (
            <p key={teks} className="max-w-xl animate-[teaterMuncul_1.2s_ease-out] text-center text-xl leading-relaxed text-[#fff0e4] [text-shadow:0_2px_16px_#000] md:text-2xl" style={{ fontFamily: SERIF }}>
              {teks}
            </p>
          )}
          {titik && (
            <p className="max-w-xl text-center text-xl leading-relaxed text-[#fff0e4] [text-shadow:0_2px_16px_#000] md:text-2xl" style={{ fontFamily: SERIF }}>
              Lihat ke arah kursi. Dari sini, yang paling terang adalah lightstick mereka.
            </p>
          )}
        </div>

        <div className={`pointer-events-none absolute inset-x-0 z-30 flex flex-col items-center gap-3 px-4 ${isMobile ? 'bottom-[max(9rem,calc(env(safe-area-inset-bottom,0px)+8.5rem))] landscape:bottom-[max(1rem,env(safe-area-inset-bottom,0px))] landscape:flex-row landscape:justify-center landscape:px-36' : 'bottom-8'}`}>
          {kabar && !isMobile && (
            <div role="status" className="rounded-2xl bg-black/60 px-5 py-3 text-center text-white">
              <p className="text-base" style={{ fontFamily: SERIF }}>{kabar[0]}</p>
              <p className="text-sm text-white/75">{kabar[1]}</p>
            </div>
          )}
          {petunjuk && !isMobile && <p className="max-w-md text-center text-sm text-white/75 [text-shadow:0_1px_8px_#000]">{petunjuk}</p>}
          {tahap === 'jelajah' && mode === 'kursi' && <button type="button" className={UTAMA} onClick={dudukSaja}>Duduk</button>}
          {(tahap === 'bebas' || tahap === 'jelajah') && (
            <div className="flex flex-wrap justify-center gap-2">
              {(mode === 'kursi' || tahap === 'bebas') && <button type="button" className={HALUS} onClick={() => pindah('panggung')}>{mode === 'kursi' ? 'Ke balik tirai' : 'Ulangi dari balik tirai'}</button>}
              {(mode === 'panggung' || tahap === 'bebas') && <button type="button" className={HALUS} onClick={() => pindah('kursi')}>Tonton dari kursi</button>}
            </div>
          )}
          {['tonton', 'siap', 'tari', 'puncak'].includes(tahap) && <button type="button" className={HALUS} onClick={lewati}>Lewati</button>}
          {tahap === 'ambil' && (
            <button type="button" className={UTAMA} onClick={berdiri}>
              {getKisahRead().has(CAHAYA_TEATER) ? 'Berdiri' : 'Ambil cahaya dari malam ini'}
            </button>
          )}
        </div>

        {tahap === 'tari' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex justify-center">
            <svg ref={panahRef} viewBox="0 0 48 48" className="h-14 w-14 opacity-0 transition-opacity duration-300 [filter:drop-shadow(0_1px_8px_#000)]">
              <path d="M24 6 38 26H29V42H19V26H10Z" fill="#ffe6cc" fillOpacity="0.9" />
            </svg>
          </div>
        )}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-20 bg-black transition-opacity duration-300 ${tirai ? 'opacity-100' : 'opacity-0'}`} />
        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
      </div>
    </>
  );
}
