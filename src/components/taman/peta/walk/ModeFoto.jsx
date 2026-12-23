/**
 * Mode foto: semua tombol kota disembunyikan, sudut dan jaraknya diatur, lalu
 * gambarnya disimpan atau dibagikan. Berjalan dan menoleh tetap bisa.
 */
import React, { useEffect, useRef, useState } from 'react';
import { playSfx } from '../../../../lib/townSfx';
import { pill } from './hudStyle';

const CSS = `
html[data-foto="1"] body *{visibility:hidden!important}
html[data-foto="1"] body canvas,html[data-foto="1"] body .pw-foto,html[data-foto="1"] body .pw-foto *,html[data-foto="1"] body .pw-sentuh,html[data-foto="1"] body [aria-modal="true"],html[data-foto="1"] body [aria-modal="true"] *,html[data-foto="1"] body [role="alert"],html[data-foto="1"] body [role="alert"] *{visibility:visible!important}
@keyframes pw-kilat{from{opacity:.85}to{opacity:0}}
`;
const ZOOM = [0.8, 3];
const nama = () => `armeniaca-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}.jpg`;

export default function ModeFoto({ bus, isMobile, live }) {
  const [buka, setBuka] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [hasil, setHasil] = useState(null); // { url, file }
  const [sibuk, setSibuk] = useState(false);
  const aksi = useRef({});
  const on = buka && live;

  const tutup = () => {
    setBuka(false);
    setHasil(null);
  };
  const ambil = async () => {
    if (sibuk || hasil || !bus.jepret) return;
    setSibuk(true);
    const b = await bus.jepret();
    setSibuk(false);
    if (!b) return;
    playSfx('tap');
    setHasil({ url: URL.createObjectURL(b), file: new File([b], nama(), { type: 'image/jpeg' }) });
  };
  const simpan = () => {
    const a = document.createElement('a');
    a.href = hasil.url;
    a.download = hasil.file.name;
    a.click();
  };
  const bisaBagi = Boolean(hasil && navigator.canShare?.({ files: [hasil.file] }));
  useEffect(() => {
    aksi.current = { on, live, ambil, tutup, hasil, simpan };
  });
  useEffect(() => {
    const u = hasil?.url;
    return u ? () => URL.revokeObjectURL(u) : undefined;
  }, [hasil]);

  useEffect(() => {
    if (!on) return undefined;
    document.documentElement.dataset.foto = '1';
    if (document.pointerLockElement) document.exitPointerLock?.();
    return () => {
      delete document.documentElement.dataset.foto;
    };
  }, [on]);
  useEffect(() => {
    bus.foto = on ? { zoom } : null;
    return () => {
      bus.foto = null;
    };
  }, [bus, on, zoom]);

  useEffect(() => {
    const onKey = (e) => {
      const A = aksi.current;
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey || (t && (t.tagName === 'TEXTAREA' || t.isContentEditable || (t.tagName === 'INPUT' && t.type !== 'range')))) return;
      if (e.code === 'KeyF' && !e.repeat && A.live) {
        if (A.on) A.tutup();
        else setBuka(true);
        return;
      }
      if (!A.on) return;
      if (e.key === 'Escape') {
        if (A.hasil) setHasil(null);
        else A.tutup();
      } else if (e.code === 'Enter' || e.code === 'Space') {
        if (t?.tagName === 'BUTTON') return;
        if (!e.repeat) A.ambil();
      } else if (!/^Key[EGBPM]$/.test(e.code)) return;
      // Tombol lain di kota tidak ikut menanggapi.
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onWheel = (e) => {
      if (aksi.current.on && !aksi.current.hasil) setZoom((z) => Math.min(ZOOM[1], Math.max(ZOOM[0], z * (1 - e.deltaY * 0.0015))));
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  if (!live) return null;
  if (!on)
    return (
      <button
        type="button"
        onClick={() => {
          setZoom(1);
          setBuka(true);
        }}
        aria-keyshortcuts="F"
        title="Mode foto (F)"
        className={`${pill} absolute z-20 flex items-center gap-2 ${isMobile ? 'top-[196px] left-4 h-9 px-3 text-xs' : 'top-[284px] left-6 h-9 px-3.5 text-[13px]'}`}
      >
        <i className="ri-camera-line" />
        <span>Foto</span>
      </button>
    );

  const tombol = 'flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition active:scale-95';
  return (
    <div className="pw-foto pointer-events-none absolute inset-0 z-[60]">
      <style>{CSS}</style>
      <button type="button" onClick={tutup} aria-label="Selesai memotret" className={`${pill} absolute right-4 top-4 flex h-11 items-center gap-2 px-4 text-sm`}>
        <i className="ri-close-line text-lg" />
        <span>Selesai</span>
      </button>
      {!hasil && (
        <>
          <label className={`${pill} absolute bottom-6 left-1/2 flex h-11 w-[min(46vw,260px)] -translate-x-1/2 items-center gap-3 px-4`}>
            <i className="ri-zoom-out-line" />
            <input type="range" aria-label="Jarak pandang" min={ZOOM[0]} max={ZOOM[1]} step="0.01" value={zoom} onChange={(e) => setZoom(+e.target.value)} className="min-w-0 flex-1 accent-amber-200" />
            <i className="ri-zoom-in-line" />
          </label>
          <button
            type="button"
            onClick={ambil}
            disabled={sibuk}
            aria-label="Ambil foto"
            className="pointer-events-auto absolute right-6 top-1/2 h-[68px] w-[68px] -translate-y-1/2 rounded-full border-4 border-white/90 bg-white/35 shadow-lg transition active:scale-90"
          />
          {!isMobile && <p className="absolute bottom-[76px] left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-white/90 [text-shadow:0_1px_3px_rgba(0,0,0,.8)]">Seret untuk menoleh, WASD untuk pindah, Enter untuk memotret</p>}
        </>
      )}
      {hasil && (
        <div role="dialog" aria-label="Hasil foto" className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#1c1614]/70 p-4 backdrop-blur-sm">
          <img src={hasil.url} alt="Foto kota yang baru diambil" className="max-h-[70vh] max-w-[86vw] rounded-lg border-[6px] border-[#fdf6e6] shadow-2xl" />
          <div className="flex flex-wrap justify-center gap-2.5">
            <button type="button" autoFocus onClick={simpan} className={`${tombol} bg-amber-200 text-[#2a1f30]`}>
              <i className="ri-download-line" /> Simpan
            </button>
            {bisaBagi && (
              <button type="button" onClick={() => navigator.share({ files: [hasil.file] }).catch(() => {})} className={`${tombol} bg-white/90 text-[#2a1f30]`}>
                <i className="ri-share-line" /> Bagikan
              </button>
            )}
            <button type="button" onClick={() => setHasil(null)} className={`${tombol} bg-black/45 text-white ring-1 ring-white/25`}>
              Foto lagi
            </button>
          </div>
          <div className="pointer-events-none absolute inset-0 bg-white" style={{ animation: 'pw-kilat .35s ease-out both' }} />
        </div>
      )}
    </div>
  );
}
