/**
 * Lapisan DOM untuk menjelajah (jelajah.js): tombol angin, nama tempat di titik
 * pandang, dan kabar singkat saat menemukan sesuatu.
 */
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { getKisah } from '../linimasa/kisahBandung';
import { getSorot, subscribeSorot } from '../linimasa/jejakSorot';
import { getTunas, subscribeTunas } from '../linimasa/jejakTunas';
import { getJejak, subscribeJejak } from '../linimasa/jejak';
import { getKisahRead, subscribeKisahRead } from '../linimasa/kisahRead';
import { CAHAYA, jumlahCahaya } from '../linimasa/konser';
import HitungKelopak from '../../kit/HitungKelopak';
import { getJelajah, kabari, subscribeJelajah } from './jelajah';
import { pill } from './hudStyle';

const KENAL_KEY = 'armeniaca.anginKenal';
const kenal = () => {
  try {
    return localStorage.getItem(KENAL_KEY) === '1';
  } catch {
    return true;
  }
};
export const JUMLAH_NAMA = 7;

export default function JelajahHud({ bus, isMobile, live }) {
  const { pesan, koleksi } = useSyncExternalStore(subscribeJelajah, getJelajah);
  const cahaya = jumlahCahaya(useSyncExternalStore(subscribeKisahRead, getKisahRead));
  // Kalimat jejak memakai tempat di atas; kabar pindah ke bawah.
  const jejakTunas = useSyncExternalStore(subscribeTunas, getTunas);
  const jejakSorot = useSyncExternalStore(subscribeSorot, getSorot);
  const penuh = !!(useSyncExternalStore(subscribeJejak, getJejak).teks || jejakTunas.teks || jejakSorot.teks);
  // Kabar yang sudah tayang sebelum HUD ini dipasang tidak diulang.
  const [lewat, setLewat] = useState(() => getJelajah().pesan?.no ?? 0);
  const no = pesan?.no ?? 0;

  useEffect(() => {
    if (no <= lewat) return undefined;
    const t = setTimeout(() => setLewat(no), 4600);
    return () => clearTimeout(t);
  }, [no, lewat]);

  useEffect(() => {
    if (!live) return undefined;
    const tiup = () => {
      if (!bus.tiup?.()) return;
      try {
        localStorage.setItem(KENAL_KEY, '1');
      } catch {
        /* petunjuknya muncul lagi lain kali */
      }
    };
    bus.tiupTombol = tiup;
    const onKey = (e) => {
      const t = e.target;
      if (e.code !== 'KeyG' || e.repeat || e.metaKey || e.ctrlKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) return;
      tiup();
    };
    window.addEventListener('keydown', onKey);
    const t = kenal()
      ? 0
      : setTimeout(() => {
          if (!kenal() && !getKisah().lepas && !bus.jalan?.ride) kabari('Mau ke mana dulu?', isMobile ? 'Ketuk Angin, nanti ia menunjukkan jalan.' : 'Tekan G, nanti angin menunjukkan jalan.');
        }, 16000);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(t);
    };
  }, [live, bus, isMobile]);

  return (
    <>
      <div
        ref={(el) => {
          bus.hud.nama = el;
        }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[12] overflow-hidden"
        style={{ visibility: live ? 'visible' : 'hidden' }}
      >
        {Array.from({ length: JUMLAH_NAMA }, (_, i) => (
          <div
            key={i}
            className="absolute left-0 top-0 whitespace-nowrap text-[#fff6e8] text-[13px] md:text-sm font-semibold data-[bidik='1']:text-[#ffe08a]"
            style={{ display: 'none', textShadow: '0 1px 2px rgba(18,12,16,.95), 0 0 8px rgba(18,12,16,.75)' }}
          >
            <span />
            <i className="absolute left-1/2 top-full mt-0.5 h-4 w-px -translate-x-1/2 bg-current opacity-70" />
          </div>
        ))}
      </div>

      {live && (
        <button
          type="button"
          onClick={() => bus.tiupTombol?.()}
          aria-keyshortcuts="G"
          title="Angin penunjuk jalan (G)"
          className={`${pill} absolute z-20 flex items-center gap-2 ${
            isMobile ? 'top-[152px] left-4 h-9 px-3 text-xs' : 'top-[238px] left-6 h-9 px-3.5 text-[13px]'
          }`}
        >
          <i className="ri-windy-line" />
          <span>Angin</span>
        </button>
      )}

      {live && koleksi && (
        <div className={`absolute right-4 z-20 ${isMobile ? 'top-[148px]' : 'top-[76px] md:right-6'}`}>
          <HitungKelopak ruang={koleksi} tampil />
        </div>
      )}

      {live && cahaya > 0 && (
        <div
          title="Cahaya lightstick yang sudah terkumpul"
          className={`pointer-events-none absolute z-20 flex items-center gap-2 rounded-full bg-black/45 text-white/85 ring-1 ring-white/15 backdrop-blur-sm ${
            isMobile ? 'top-[240px] left-4 h-9 px-3 text-xs' : 'top-[330px] left-6 h-9 px-3.5 text-[13px]'
          }`}
        >
          <span aria-hidden="true" className="h-4 w-1.5 rounded-full bg-[#ff7da6]" style={{ opacity: 0.4 + (0.6 * cahaya) / CAHAYA.length }} />
          <span>
            {cahaya} dari {CAHAYA.length} cahaya
          </span>
        </div>
      )}

      {live && no > lewat && (
        <div
          key={no}
          role="status"
          className={`pw-rise pointer-events-none absolute left-1/2 ${pesan.bawah || penuh ? (isMobile ? 'bottom-[80px]' : 'bottom-[156px]') : 'top-[68px] md:top-24'} z-20 w-max max-w-[min(78vw,360px)] rounded-2xl bg-[#1c1614]/75 px-5 py-2.5 text-center text-[#fff6e8] shadow-lg backdrop-blur-sm`}
          style={{ transform: 'translateX(-50%)' }}
        >
          <p className="font-header text-lg leading-tight">{pesan.judul}</p>
          {pesan.teks && <p className="mt-0.5 text-xs text-white/85">{pesan.teks}</p>}
        </div>
      )}
    </>
  );
}
