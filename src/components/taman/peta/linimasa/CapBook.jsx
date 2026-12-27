/**
 * Buku Perjalanan (buku.js, isiBuku.js): tombol kecil di HUD mode jalan, kilasan
 * cap saat baru tercetak, dan bukunya, yang bisa dibuka kapan saja: rute, kota,
 * enam pulau, dan catatan jelajah.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import CatatanJelajah from '../walk/CatatanJelajah';
import { useAdaTeks } from './adaTeks';
import { Perjalanan, Tempat, useCaps } from './BukuHalaman';
import { punyaBuku, subscribeBuku } from './buku';
import { CAPS } from './capStasiun';
import CapSvg from './CapTinta';
import { LihatFoto } from './FotoDiBuku';
import { getFoto, subscribeFoto } from './fotoRel';
import { judulFoto } from './kartuFoto';
import { HALAMAN, PULAU, berikutnya, jumlahSinggah } from './isiBuku';

const TAB = [
  { id: 'rute', nama: 'Perjalanan' },
  ...HALAMAN.map((H) => ({ id: H.id, nama: H.nama.replace(/^(Pulau|Terminal) | Armeniaca$/g, '') })),
  { id: 'catatan', nama: 'Catatan' },
];
const CSS = `@keyframes capThunk{0%{transform:scale(1.9) rotate(-14deg);opacity:0}55%{transform:scale(.94) rotate(-4deg);opacity:1}70%{transform:scale(1.03)}100%{transform:scale(1) rotate(-4deg)}}
@keyframes capIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.buku-gerak{animation:none!important}}`;

/**
 * open/onOpen/onClose dipegang TamanPeta: buku yang terbuka ikut menjeda mode
 * jalan (kursor lepas, WASD berhenti), dan tombol B membukanya.
 * onNaik(id stasiun): tutup buku lalu naik kereta ke sana.
 */
export default function CapBook({ isMobile, open, onOpen, onClose, onNaik }) {
  const caps = useCaps();
  const punya = useSyncExternalStore(subscribeBuku, punyaBuku);
  const [hal, setHal] = useState('rute');
  const [fresh, setFresh] = useState(null);
  const { baru } = useSyncExternalStore(subscribeFoto, getFoto);
  const [fotoBaru, setFotoBaru] = useState(null);
  const [lihat, setLihat] = useState(null); // foto (atau lembarnya) yang sedang dibuka besar
  const lihatKini = useRef(null);
  useEffect(() => {
    lihatKini.current = lihat;
  }, [lihat]);
  const trigger = useRef(null);
  const closeBtn = useRef(null);
  const isi = useRef(null);
  const seen = useRef(new Set(Object.keys(caps)));
  // Cap baru → kilasan cap di layar beberapa detik; bukunya nanti terbuka di halaman itu.
  useEffect(() => {
    const n = Object.keys(caps).find((k) => !seen.current.has(k));
    for (const k of Object.keys(caps)) seen.current.add(k);
    // Cap kota tercetak bersamaan dengan diambilnya buku, yang langsung terbuka.
    if (!n || n === 'kota') return;
    setFresh(CAPS.find((c) => c.id === n));
    setHal(n);
  }, [caps]);
  useEffect(() => {
    if (!baru) return;
    setFotoBaru(baru);
    setHal(baru.id);
  }, [baru]);
  useEffect(() => setLihat(null), [hal, open]);
  const teks = useAdaTeks();
  const tunda = isMobile && teks;
  useEffect(() => {
    if (!fotoBaru || tunda) return undefined;
    const t = setTimeout(() => setFotoBaru(null), 7000);
    return () => clearTimeout(t);
  }, [fotoBaru, tunda]);
  useEffect(() => {
    if (!fresh || tunda) return undefined;
    const t = setTimeout(() => setFresh(null), 4800);
    return () => clearTimeout(t);
  }, [fresh, tunda]);
  useEffect(() => {
    if (isi.current) isi.current.scrollTop = 0;
    isi.current?.closest('[role=dialog]')?.querySelector(`[data-tab="${hal}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [hal, open, lihat]);
  // Fokus pindah ke tombol tutup saat buku dibuka, kembali ke tombol buku
  // saat ditutup; Tab tidak keluar dari buku; Esc/B menutup, panah kiri dan
  // kanan membalik halaman.
  useEffect(() => {
    if (!open) return undefined;
    const back = trigger.current;
    closeBtn.current?.focus();
    const onKey = (e) => {
      const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Escape' || e.code === 'KeyB') {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape' && lihatKini.current) setLihat(null);
        else onClose();
      } else if (arah) {
        e.preventDefault();
        e.stopPropagation();
        setHal((h) => TAB[Math.min(TAB.length - 1, Math.max(0, TAB.findIndex((t) => t.id === h) + arah))].id);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const t = [...(closeBtn.current?.closest('[role=dialog]')?.querySelectorAll('button') ?? [])];
        t[(t.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + t.length) % t.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      back?.focus?.();
    };
  }, [open, onClose]);
  if (!punya) return null;
  const lanjut = fresh && berikutnya(caps);
  const kartu = (fresh || fotoBaru) && !open && !tunda;
  return (
    <>
      <style>{CSS}</style>
      <button
        ref={trigger}
        type="button"
        onClick={onOpen}
        aria-keyshortcuts="B"
        aria-haspopup="dialog"
        className={`absolute z-20 flex items-center gap-2 rounded-full bg-black/45 backdrop-blur-sm ring-1 ring-white/15 text-white/85 hover:bg-black/60 transition ${
          isMobile ? 'top-[108px] left-4 h-9 px-3 text-xs' : 'top-[192px] left-6 h-9 px-3.5 text-[13px]'
        }`}
        title={`Buku Perjalanan: ${jumlahSinggah(caps)} dari ${PULAU.length} pulau disinggahi (B)`}
      >
        <i className="ri-book-2-line" />
        <span>
          Buku {jumlahSinggah(caps)}/{PULAU.length}
        </span>
      </button>

      {kartu && (
        <div role="status" className={`buku-gerak pointer-events-none absolute z-20 ${isMobile ? 'right-4 top-[68px]' : 'right-8 bottom-24'} flex items-center gap-3 rounded-2xl bg-[#f6ecd8]/95 px-4 py-3 shadow-xl ring-1 ring-black/10`} style={{ animation: 'capIn .35s ease-out' }}>
          {fotoBaru && (
            <div className="buku-gerak -rotate-2 bg-[#fffaf0] p-1.5 shadow-md" style={{ animation: 'capIn .4s ease-out' }}>
              <img src={fotoBaru.url} alt="" className={`aspect-[3/2] object-cover ${isMobile ? 'w-[108px]' : 'w-[168px]'}`} />
            </div>
          )}
          {fresh && (
            <div className="buku-gerak" style={{ animation: 'capThunk .55s cubic-bezier(.3,1.4,.5,1) .15s both' }}>
              <CapSvg cap={fresh} size={isMobile ? 64 : 80} />
            </div>
          )}
          <div className="max-w-[210px] text-[#3a2a20]">
            <p className="font-semibold leading-tight">{fresh ? `${fresh.name} tercatat di bukumu` : `Keretamu di ${judulFoto(fotoBaru)}`}</p>
            {fotoBaru && !lanjut && <p className="mt-1 text-xs opacity-80">Fotonya ada di bukumu.</p>}
            {lanjut && <p className="mt-1 text-xs opacity-80">Berikutnya: {lanjut.judul.replace(/^S/, 's')}</p>}
          </div>
        </div>
      )}

      {open && (
        <div
          className="absolute inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-2 md:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Buku Perjalanan"
        >
          <div className="buku-gerak flex max-h-[94dvh] w-full max-w-4xl flex-col rounded-lg bg-[#7a3026] p-2 text-[#3a2a20] shadow-2xl md:h-[640px] md:p-3" style={{ animation: 'capIn .3s ease-out' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-end gap-2">
              <div role="tablist" aria-label="Halaman buku" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
                {TAB.map((t) => {
                  const pilih = t.id === hal;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      data-tab={t.id}
                      aria-selected={pilih}
                      onClick={() => setHal(t.id)}
                      className={`h-10 shrink-0 rounded-t-md px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#3a2a20] ${pilih ? 'bg-[#f3e6cc] font-semibold' : 'bg-[#d8c199] hover:bg-[#e6d4af]'}`}
                    >
                      {t.nama}
                      {caps[t.id] && t.id !== 'kota' && <i className="ri-check-line ml-1 text-[#a3483a]" aria-label="sudah disinggahi" />}
                    </button>
                  );
                })}
              </div>
              <button
                ref={closeBtn}
                type="button"
                onClick={onClose}
                className="mb-0.5 h-10 w-10 shrink-0 rounded-full text-2xl text-[#fff6e4] hover:bg-black/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#fff6e4]"
                aria-label="Tutup buku"
              >
                <i className="ri-close-line" />
              </button>
            </div>
            <div
              ref={isi}
              role="tabpanel"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-b-md bg-[#f3e6cc] p-5 pb-16 md:p-8"
              style={
                hal === 'catatan' || lihat || isMobile
                  ? undefined
                  : { backgroundImage: 'linear-gradient(90deg, transparent calc(50% - 26px), rgba(90,60,30,.16) calc(50% - 1px), rgba(90,60,30,.3) 50%, rgba(90,60,30,.16) calc(50% + 1px), transparent calc(50% + 26px))' }
              }
            >
              {lihat ? <LihatFoto isi={lihat} onKembali={() => setLihat(null)} /> : hal === 'rute' ? <Perjalanan onBuka={setHal} onNaik={onNaik} onLihat={setLihat} /> : hal === 'catatan' ? <CatatanJelajah /> : <Tempat key={hal} id={hal} onNaik={onNaik} onLihat={setLihat} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
