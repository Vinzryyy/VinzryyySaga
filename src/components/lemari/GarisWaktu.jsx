/**
 * Laci "Kenangan": garis waktu semua show Eli yang tercatat. Satu batang =
 * satu show; yang tinggi punya kostum di lemari, yang emas menyimpan benda
 * kenangan. Penggesernya <input type="range">, jadi panah kiri/kanan pindah
 * satu show dan pembaca layar menyebut tanggalnya.
 */
import { useMemo } from 'react';
import { KENANGAN } from '../../data/lemariKenangan';
import { CATATAN_MAX, ringkasHari, setHari, tahunan, tanggalHari } from '../../lib/lemariKenangan';

const TOMBOL = 'inline-flex h-9 flex-shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-bold text-white/85 transition-colors hover:border-white/40 hover:text-white disabled:opacity-35';

const GarisWaktu = ({ shows, idx, onIdx, dibuka, catatan, onCatatan, onBerikut, onAlbum, onPakai }) => {
  const n = shows.length;
  const show = shows[idx];
  const batang = useMemo(() => {
    const d = { ada: '', tidak: '' };
    shows.forEach((s, i) => {
      const x = i + 0.5;
      if (setHari(s)) d.ada += `M${x} 100V38`;
      else d.tidak += `M${x} 100V66`;
    });
    return d;
  }, [shows]);
  const tahun = useMemo(() => tahunan(shows), [shows]);
  const posisi = (i) => `${((i + 0.5) / n) * 100}%`;
  const set = setHari(show);
  return (
    <div className="flex h-full flex-col justify-between gap-1 px-3 pb-3 pt-1 sm:px-5">
      <div className="flex items-center gap-2">
        <button type="button" className={`${TOMBOL} w-9 px-0`} disabled={idx <= 0} onClick={() => onIdx(idx - 1)} aria-label="Show sebelumnya" title="Show sebelumnya">
          <i className="ri-arrow-left-s-line text-lg" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="truncate font-header text-[15px] font-black leading-tight text-[#fbeee0] lg:text-lg">
            {set?.name || show.unitSong || show.setlist}
          </p>
          <p className="truncate text-[11px] leading-snug text-white/70 lg:text-xs">
            <span className="max-sm:hidden">{tanggalHari(show.date)} · {ringkasHari(show)}</span>
            {/* Layar sempit: tanpa nama hari, dan tanpa setlist kalau ada teman satu unit. */}
            <span className="sm:hidden">{tanggalHari(show.date).replace(/^\S+ /, '')} · {ringkasHari(show.partner ? { ...show, setlist: '' } : show)}</span>
          </p>
        </div>
        <button type="button" className={`${TOMBOL} w-9 px-0`} disabled={idx >= n - 1} onClick={() => onIdx(idx + 1)} aria-label="Show berikutnya" title="Show berikutnya">
          <i className="ri-arrow-right-s-line text-lg" aria-hidden="true" />
        </button>
      </div>

      <div className="relative h-[3.6rem] flex-shrink-0 lg:h-[4.4rem]">
        <input
          type="range"
          min={0}
          max={n - 1}
          value={idx}
          onChange={(e) => onIdx(Number(e.target.value))}
          aria-label="Garis waktu show Eli"
          aria-valuetext={`Show ke-${show.no}, ${tanggalHari(show.date)}, ${set?.name || show.unitSong || show.setlist}`}
          className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-ew-resize opacity-0"
        />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-4 top-0 rounded-lg ring-[#e3bd6a] peer-focus-visible:ring-2">
          <svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path d={batang.tidak} stroke="rgba(255,255,255,0.26)" strokeWidth="0.55" />
            <path d={batang.ada} stroke="#c9707f" strokeWidth="0.65" />
          </svg>
          {KENANGAN.map((k) => {
            const i = shows.findIndex((s) => s.no === k.show);
            if (i < 0) return null;
            const buka = dibuka.includes(k.id);
            return (
              <span key={k.id} className="absolute bottom-0 top-0 w-px -translate-x-1/2 bg-[#e3bd6a]/70 lg:w-0.5 lg:bg-[#e3bd6a]" style={{ left: posisi(i) }}>
                <span className={`absolute -top-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 lg:h-2.5 lg:w-2.5 border border-[#e3bd6a] ${buka ? 'bg-[#e3bd6a]' : 'bg-[#1c1012]'}`} />
              </span>
            );
          })}
          <span className="absolute -bottom-0.5 -top-0.5 w-[3px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]" style={{ left: posisi(idx) }}>
            <span className="absolute -bottom-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white" />
          </span>
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3">
          {tahun.filter((t, i) => i || (tahun[1]?.di ?? 1) > 0.06).map((t) => (
            <span key={t.tahun} className={`absolute text-[9.5px] font-bold leading-3 lg:text-[11px] ${show.date.startsWith(t.tahun) ? 'text-[#f0cf83]' : 'text-white/50'}`} style={{ left: `${t.di * 100}%` }}>
              {t.tahun}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 lg:gap-2">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 focus-within:border-[#e3bd6a]">
          <i className="ri-quill-pen-line text-[#e3bd6a]" aria-hidden="true" />
          <input
            type="text"
            value={catatan}
            maxLength={CATATAN_MAX}
            onChange={(e) => onCatatan(e.target.value)}
            placeholder="Kenanganmu di hari ini…"
            aria-label={`Kenanganmu tentang show ${tanggalHari(show.date)}, tersimpan di browser ini`}
            className="min-w-0 flex-1 select-text bg-transparent text-base text-white outline-none placeholder:text-white/45 sm:text-[13px]"
          />
        </label>
        {set && (
          <button type="button" className={`${TOMBOL} max-sm:hidden`} onClick={onPakai}>
            <i className="ri-t-shirt-line" aria-hidden="true" /> Dandani dari sini
          </button>
        )}
        <button type="button" className={TOMBOL} onClick={onAlbum} aria-label={`Album kenangan, ${dibuka.length} dari ${KENANGAN.length} dibuka`}>
          <i className="ri-book-open-line" aria-hidden="true" /> {dibuka.length}/{KENANGAN.length}
        </button>
        <button type="button" onClick={onBerikut} className="inline-flex h-9 flex-shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-b from-[#f0cf83] to-[#c8952a] px-3.5 text-xs font-black text-[#2a1416] active:scale-95">
          <i className="ri-sparkling-2-line" aria-hidden="true" /> <span className="sm:hidden">Cari</span><span className="hidden sm:inline">Kenangan berikutnya</span>
        </button>
      </div>
    </div>
  );
};

export default GarisWaktu;
