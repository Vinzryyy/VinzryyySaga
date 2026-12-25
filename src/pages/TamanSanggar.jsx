/**
 * ArmeniacaTown: ruang dalam Sanggar Tari di Pulau Bandung. Pengunjung ambil
 * selendang, mengikuti ketukan kendang di depan cermin, lalu selendang lain
 * ikut menari satu per satu. Di akhir ia membawa cahaya lightstick pertama
 * (linimasa/konser.js). Scene, irama, dan ukurannya di components/taman/sanggar/.
 */
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import Seo from '../components/Seo';
import { isMotionOff } from '../lib/motionPref';
import { PAGES } from '../lib/pageMeta';
import { playSfx } from '../lib/townSfx';
import { playTrainSfx } from '../lib/trainSfx';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import AmbientAudio from '../components/taman/AmbientAudio';
import TownPageFade from '../components/taman/TownPageFade';
import useRoomScrollLock from '../components/taman/useRoomScrollLock';
import HitungKelopak from '../components/taman/kit/HitungKelopak';
import RacikDulu from '../components/taman/kit/RacikDulu';
import { NADA_KELOPAK, ambilKelopak, jumlahKelopak, kabarKelopakBaru, totalKelopak } from '../components/taman/kit/kelopakRuang';
import { titikAwal } from '../components/taman/kit/KameraTitik';
import { useIsTouchDevice } from '../components/taman/r4/utils';
import { MobileFPVControls } from '../components/taman/r1/ui';
import { CAHAYA_SANGGAR, ambilCahaya, kabarCahaya } from '../components/taman/peta/linimasa/konser';
import { getKisahRead } from '../components/taman/peta/linimasa/kisahRead';
import SanggarScene from '../components/taman/sanggar/SanggarScene';
import { NADA, PERLU, TITIK, WAKTU, menuju, pas, teksLatihan } from '../components/taman/sanggar/layout';

const SERIF = '"Fraunces Variable", serif';
const BAYANG = '[text-shadow:0_2px_16px_#000,0_0_4px_#0009]';
const TOMBOL = 'pointer-events-auto rounded-full px-5 py-2.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60';
const UTAMA = `${TOMBOL} bg-[#ffe2b8] text-[#3a2010] font-medium hover:bg-white`;
const HALUS = `${TOMBOL} border border-white/25 bg-black/45 text-white/85 hover:bg-white/10`;

/** Tombol kendang: lingkaran luar mengecil, pukul saat bertemu tepinya. */
function TombolKendang({ waktu, n, onPukul }) {
  const lingkar = useRef(null);
  const diam = isMotionOff();
  useEffect(() => {
    if (diam) return undefined;
    let id = 0;
    const jalan = () => {
      const m = menuju(waktu.current.t);
      if (lingkar.current) {
        lingkar.current.style.transform = `scale(${1 + m * 0.9})`;
        lingkar.current.style.opacity = String(0.25 + 0.75 * (1 - m));
      }
      id = requestAnimationFrame(jalan);
    };
    id = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(id);
  }, [waktu, diam]);
  return (
    <div className="relative my-5 grid place-items-center">
      {!diam && <span ref={lingkar} aria-hidden="true" className="absolute h-24 w-24 rounded-full border-2 border-[#ffd08a]" />}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onPukul();
        }}
        onClick={(e) => e.detail === 0 && onPukul()}
        className="pointer-events-auto grid h-24 w-24 touch-none place-items-center rounded-full border border-white/30 bg-[#8a5a38]/90 text-[#fff0d8] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <span className="text-center leading-tight">
          <span className="block text-base font-medium">Pukul</span>
          <span className="block text-xs text-white/75 tabular-nums">{n} dari {PERLU}</span>
        </span>
      </button>
    </div>
  );
}

function Kalimat({ isi }) {
  if (!isi) return null;
  return (
    <div key={isi.teks} className={`max-w-xl animate-[sanggarMuncul_1.2s_ease-out] text-center text-[#fff4e6] ${BAYANG}`} style={{ fontFamily: SERIF }}>
      <p className="text-xl leading-relaxed md:text-2xl">{isi.teks}</p>
      {isi.tanggal && <p className="mt-1 text-sm text-white/80">Tweet @H_EliJKT48, {isi.tanggal}</p>}
    </div>
  );
}

export default function TamanSanggarPage() {
  const isMobile = useIsTouchDevice();
  const rootRef = useRef(null);
  useRoomScrollLock(rootRef);
  const joystickRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  const waktu = useRef({ latihan: false, t: 0, langkah: -1, n: 0, terakhir: -1, hentak: 0, ramai: false, lewati: false, akhir: -1, sore: 1, stick: 0, selesai: false, kabari: false, teks: null });
  const titikRef = useRef(titikAwal());
  // jelajah → latihan → ramai → ambil → bebas
  const [tahap, setTahap] = useState('jelajah');
  const [n, setN] = useState(0);
  const [meleset, setMeleset] = useState(false);
  const [teks, setTeks] = useState(null);
  const [kabar, setKabar] = useState(null);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (import.meta.env.DEV) window.__sanggar = { waktu, titikRef };
    return () => {
      delete window.__sanggar;
    };
  }, []);
  useEffect(() => {
    if (!kabar) return undefined;
    const t = setTimeout(() => setKabar(null), 7000);
    return () => clearTimeout(t);
  }, [kabar]);

  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hover]);

  const mulai = useCallback(() => {
    if (waktu.current.latihan) return;
    waktu.current.latihan = true;
    Object.assign(titikRef.current, { aktif: true, titik: TITIK, off: null });
    playSfx('paperSlide');
    setTahap('latihan');
  }, []);
  const pukul = useCallback(() => {
    const w = waktu.current;
    if (!w.latihan || w.n >= PERLU || w.lewati) return;
    const ke = pas(w.t, w.terakhir, isMotionOff());
    playTrainSfx('kendang', ke === null ? 0.4 : 1, 0, ke === null ? 'pak' : 'dang');
    if (ke === null) {
      setMeleset(true);
      return;
    }
    w.terakhir = ke;
    playTrainSfx('angklung', 0.8, 0, NADA[w.n]);
    w.n += 1;
    w.hentak = 1;
    setMeleset(false);
    setN(w.n);
    if (w.n >= PERLU) setTahap('ramai');
  }, []);
  const lewati = () => {
    const w = waktu.current;
    if (w.akhir >= 0) {
      w.akhir = WAKTU.selesai;
      return;
    }
    w.lewati = true;
    w.n = PERLU;
    setTahap('ramai');
  };
  const selesai = useCallback(() => setTahap('ambil'), []);
  const ambil = () => {
    if (ambilCahaya(CAHAYA_SANGGAR)) setKabar(kabarCahaya(CAHAYA_SANGGAR));
    playSfx('chime');
    waktu.current.selesai = true;
    titikRef.current.aktif = false;
    setTahap('bebas');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      if (tahap === 'jelajah' && e.code === 'KeyE') mulai();
      else if (tahap === 'latihan' && (e.code === 'KeyE' || e.code === 'Space') && !(e.code === 'Space' && e.target.closest?.('button,a'))) {
        e.preventDefault();
        pukul();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tahap, mulai, pukul]);

  const berjalan = tahap === 'jelajah' || tahap === 'bebas';
  const sentuhRef = useRef({});
  /** Kelopak sampai di tangan; true bila kelimanya baru lengkap. */
  const onKelopak = useCallback((id) => {
    if (!ambilKelopak('sanggar', id)) return false;
    const n = jumlahKelopak('sanggar');
    playTrainSfx('angklung', 0.9, 0, NADA_KELOPAK[n - 1]);
    setKabar(kabarKelopakBaru('sanggar', id));
    if (n < totalKelopak('sanggar')) return false;
    playSfx('chime');
    return true;
  }, []);
  const isi = tahap === 'latihan' ? teksLatihan(n) : teks;
  const lengkap = jumlahKelopak('sanggar') === totalKelopak('sanggar');
  let petunjuk = null;
  if (tahap === 'jelajah') petunjuk = isMobile ? (lengkap ? null : 'Ketuk benda di sekitarmu, siapa tahu ada kelopaknya') : `WASD untuk berjalan, seret untuk melihat.${lengkap ? '' : ' Klik benda di sekitarmu, siapa tahu ada kelopaknya.'} Tekan E untuk ambil selendang.`;
  else if (tahap === 'latihan') {
    if (meleset) petunjuk = 'Pelan-pelan saja, tunggu lingkarannya sampai di tepi.';
    else if (n === 0) petunjuk = isMobile ? 'Ketuk saat lingkarannya sampai di tepi kendang' : 'Tekan Spasi saat lingkarannya sampai di tepi kendang';
    else petunjuk = 'Lihat ke cermin.';
  }

  return (
    <>
      <Seo {...PAGES.townSanggar} />
      <div ref={rootRef} className="relative h-[100dvh] w-full select-none overflow-hidden bg-[#1a110c]">
        <style>{'@keyframes sanggarMuncul{from{opacity:0}to{opacity:1}}'}</style>
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm text-white/60">Membuka pintu sanggar...</div>}>
          <Canvas shadows="percentage" camera={{ fov: 62, near: 0.05, far: 50, position: [0, 1.45, 3.4] }} dpr={isMobile ? [1, 1.5] : [1, 2]} gl={{ antialias: false, powerPreference: 'high-performance' }}>
            <RacikDulu teks="Membuka pintu sanggar..." kelas="bg-[#1a110c]" />
            <SanggarScene isMobile={isMobile} waktu={waktu} titikRef={titikRef} viewMode={isMobile && berjalan ? 'fpv' : 'look'} joystickRef={joystickRef} lookRef={lookRef} onTeks={setTeks} onSelesai={selesai} sentuh={{ aktif: berjalan, sentuhRef, onHover: setHover, onKelopak }} />
            <EffectComposer multisampling={4}>
              {!isMobile && <N8AO halfRes aoRadius={0.5} distanceFalloff={1} intensity={1.5} color="#24120a" />}
              <Bloom intensity={0.5} luminanceThreshold={0.94} luminanceSmoothing={0.25} mipmapBlur />
              <ToneMapping mode={ToneMappingMode.AGX} />
              <Vignette eskil={false} offset={0.3} darkness={0.42} />
            </EffectComposer>
          </Canvas>
        </Suspense>

        {isMobile && berjalan && <MobileFPVControls joystickRef={joystickRef} lookRef={lookRef} raised />}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between px-4 pt-20 md:px-6 md:pt-24">
          <Link to="/armeniacaTown/peta" className="pointer-events-auto rounded-full bg-black/45 px-4 py-2 text-xs text-white/85 transition hover:bg-black/60 hover:text-white">
            Kembali ke Pulau Bandung
          </Link>
          <div className="text-right">
            <p className={`text-sm text-white transition-opacity duration-700 ${BAYANG} ${berjalan ? 'opacity-100' : 'opacity-0'}`} style={{ fontFamily: SERIF }}>
              Sanggar Tari
            </p>
            <HitungKelopak ruang="sanggar" tampil={berjalan} />
          </div>
        </div>

        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-36 z-20 flex justify-center px-6 md:top-[11%]">
          <Kalimat isi={isi} />
        </div>

        {isMobile && berjalan && (
          <div className="pointer-events-none absolute inset-x-6 top-44 z-20 flex flex-col items-center gap-3">
            {petunjuk && <p className={`text-center text-sm text-white ${BAYANG}`}>{petunjuk}</p>}
            {kabar && <Kabar kabar={kabar} />}
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-x-0 z-30 flex flex-col items-center gap-3 px-5"
          style={{ bottom: isMobile ? (berjalan ? 'max(9rem, calc(env(safe-area-inset-bottom, 0px) + 8.5rem))' : 'calc(env(safe-area-inset-bottom, 0px) + 5.5rem)') : '1.75rem' }}
        >
          {!isMobile && kabar && <Kabar kabar={kabar} />}
          {tahap === 'latihan' && <TombolKendang waktu={waktu} n={n} onPukul={pukul} />}
          {petunjuk && !(isMobile && berjalan) && <p className={`max-w-md text-center text-sm text-white/90 ${BAYANG}`}>{petunjuk}</p>}
          {tahap === 'jelajah' && <button type="button" className={UTAMA} onClick={mulai}>Ambil selendang</button>}
          {(tahap === 'latihan' || tahap === 'ramai') && <button type="button" className={HALUS} onClick={lewati}>Lewati</button>}
          {tahap === 'ambil' && (
            <button type="button" className={UTAMA} onClick={ambil}>
              {getKisahRead().has(CAHAYA_SANGGAR) ? 'Selesai menari' : 'Bawa cahaya ini'}
            </button>
          )}
        </div>

        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
      </div>
    </>
  );
}

function Kabar({ kabar }) {
  return (
    <div role="status" className="rounded-2xl bg-black/60 px-5 py-3 text-center text-white">
      <p className="text-base" style={{ fontFamily: SERIF }}>{kabar[0]}</p>
      <p className="text-sm text-white/80">{kabar[1]}</p>
    </div>
  );
}
