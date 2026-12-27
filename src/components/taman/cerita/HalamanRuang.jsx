/**
 * Halaman ruangan cerita Tas Pos: kanvas, tombol, kalimat benda, dan percakapan.
 * Isi ruangannya dari `Scene`; apa yang terjadi saat benda dilihat dari `lihat`.
 */
import React, { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import Seo from '../../Seo';
import RotateRecommendation from '../../ui/RotateRecommendation';
import AmbientAudio from '../AmbientAudio';
import TownPageFade from '../TownPageFade';
import useRoomScrollLock from '../useRoomScrollLock';
import { useIsTouchDevice } from '../r4/utils';
import { MobileFPVControls } from '../r1/ui';
import { AdeganCerita } from './CeritaHud';
import { getAdegan, subscribeTas } from './tasPos';

const SERIF = { fontFamily: '"Fraunces Variable", Georgia, serif' };

/**
 * lihat(id, titik): kalimat yang tampil, atau null bila sudah ditangani.
 * ajak(id): tulisan tombol; panel: tampilan dari dekat yang menutupi ruangan.
 */
export default function HalamanRuang({ seo, latar, stand, eye, Scene, sceneProps, lihat, ajak, tugas, panel = null, onTuntas }) {
  const navigate = useNavigate();
  const isMobile = useIsTouchDevice();
  const rootRef = useRef(null);
  useRoomScrollLock(rootRef);
  const joystickRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  const sentuhRef = useRef({}); // benda → saat terakhir disentuh
  const adegan = useSyncExternalStore(subscribeTas, getAdegan);
  const [dekat, setDekat] = useState(null);
  const [kata, setKata] = useState(null);
  const [hover, setHover] = useState(false);
  const sibuk = Boolean(adegan) || Boolean(panel);

  useEffect(() => {
    if (!kata) return undefined;
    const t = setTimeout(() => setKata(null), 8000);
    return () => clearTimeout(t);
  }, [kata]);
  useEffect(() => {
    document.body.style.cursor = hover && !sibuk ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hover, sibuk]);

  const keluar = useCallback(() => navigate('/armeniacaTown/peta'), [navigate]);
  const sentuh = useCallback(
    (id, titik) => {
      if (getAdegan()) return;
      sentuhRef.current[id] = performance.now();
      if (id === 'pintu') {
        keluar();
        return;
      }
      const teks = lihat(id, titik);
      setKata(teks ? { teks, no: Date.now() } : null);
    },
    [keluar, lihat],
  );
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || sibuk) return;
      if (e.code === 'KeyE' && dekat) sentuh(dekat);
      else if (e.key === 'Escape') keluar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dekat, sibuk, sentuh, keluar]);
  const ajakan = dekat && (dekat === 'pintu' ? 'Keluar' : ajak(dekat));

  return (
    <>
      <Seo {...seo} />
      <div ref={rootRef} className="relative h-[100dvh] w-full select-none overflow-hidden" style={{ backgroundColor: latar }}>
        <style>{'@keyframes nenekKata{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.nenek-kata{animation:none!important}}'}</style>
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm text-[#6a4a34]">Membuka pintu...</div>}>
          <Canvas shadows="percentage" camera={{ fov: 62, near: 0.05, far: 30, position: [stand.x, eye, stand.z] }} dpr={isMobile ? [1, 1.5] : [1, 1.75]} gl={{ antialias: false, powerPreference: 'high-performance' }}>
            <Scene
              {...sceneProps}
              isMobile={isMobile}
              adegan={adegan}
              kontrol={{ paused: sibuk, viewMode: isMobile ? 'fpv' : 'look', joystickRef, lookRef, sentuhRef, onDekat: setDekat, onLihat: sentuh, onHover: setHover }}
            />
            <EffectComposer multisampling={4}>
              {!isMobile && <N8AO halfRes aoRadius={0.4} distanceFalloff={1} intensity={1.1} color="#5a3420" />}
              <Bloom intensity={0.35} luminanceThreshold={0.95} luminanceSmoothing={0.2} mipmapBlur />
              <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              <Vignette eskil={false} offset={0.3} darkness={0.22} />
            </EffectComposer>
          </Canvas>
        </Suspense>

        {isMobile && !sibuk && <MobileFPVControls joystickRef={joystickRef} lookRef={lookRef} raised />}

        {!sibuk && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start gap-3 px-4 pt-4 md:px-6 md:pt-6">
              <button type="button" onClick={keluar} className="pointer-events-auto min-h-[44px] rounded-full bg-[#fff8ea]/95 px-4 text-sm text-[#4a3022] shadow-md transition hover:bg-white">
                <i className="ri-arrow-left-line mr-1.5" />
                Keluar
              </button>
              {tugas && <p className="max-w-[31vw] rounded-2xl bg-[#fff8ea]/90 px-4 py-2.5 text-sm text-[#4a3022] shadow-md">{tugas}</p>}
            </div>
            <div className="pointer-events-none absolute inset-x-0 z-30 flex flex-col items-center gap-3 px-4" style={{ bottom: isMobile ? 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' : '2rem' }}>
              {kata && (
                <p key={kata.no} role="status" className="nenek-kata max-w-lg rounded-2xl bg-[#fff8ea] px-5 py-3 text-center text-[17px] leading-snug text-[#4a3022] shadow-lg md:text-xl" style={{ ...SERIF, animation: 'nenekKata .3s ease-out both' }}>
                  {kata.teks}
                </p>
              )}
              {ajakan ? (
                <button type="button" onClick={() => sentuh(dekat)} className="pointer-events-auto flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#b5562f] px-5 text-[15px] font-medium text-white shadow-lg transition hover:bg-[#9c4624]">
                  {!isMobile && <span className="grid h-[22px] min-w-[22px] place-items-center rounded-md bg-white/90 text-[11px] font-bold text-[#7a3518]">E</span>}
                  {ajakan}
                </button>
              ) : (
                !isMobile && !kata && <p className="rounded-full bg-[#fff8ea]/85 px-4 py-2 text-[13px] text-[#4a3022]">WASD untuk berjalan, seret untuk melihat</p>
              )}
            </div>
          </>
        )}
        {!adegan && panel}
        <AdeganCerita onTuntas={onTuntas} />
        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
      </div>
    </>
  );
}
