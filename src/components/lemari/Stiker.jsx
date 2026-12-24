/**
 * Stiker untuk "Simpan kartu". Digambar sendiri di kotak 100 × 100: `siluet`
 * jadi tepi putihnya, `isi` gambarnya. Letaknya pecahan (0..1) dari kartu,
 * jadi tetap di tempat yang sama di semua bentuk dan ukuran kartu.
 */
import { useRef } from 'react';
import { BESAR_MAX, BESAR_MIN, JENIS_STIKER, LEBAR_STIKER, geserStiker, ubahStiker } from '../../lib/lemariStiker';

const T = '#3b2a2c';
const HATI = 'M50 84C18 62 12 44 16 32C22 16 42 16 50 32C58 16 78 16 84 32C88 44 82 62 50 84Z';
const BINTANG = 'M50 12L61 38L89 40L67 58L74 86L50 70L26 86L33 58L11 40L39 38Z';
const wajahKecil = (y = 54) => (
  <>
    <circle cx="38" cy={y} r="4" fill={T} /><circle cx="62" cy={y} r="4" fill={T} />
    <circle cx="36.8" cy={y - 1.6} r="1.4" fill="#fff" /><circle cx="60.8" cy={y - 1.6} r="1.4" fill="#fff" />
    <ellipse cx="30" cy={y + 9} rx="5" ry="3" fill="#f58f92" opacity=".7" /><ellipse cx="70" cy={y + 9} rx="5" ry="3" fill="#f58f92" opacity=".7" />
  </>
);
const garis = { fill: 'none', stroke: T, strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
const tulisan = (teks, warna, besar) => (
  <text x="50" y="59" textAnchor="middle" fontFamily="'Fraunces Variable', Fraunces, Georgia, serif" fontWeight="900" fontSize={besar} fill={warna}>{teks}</text>
);

const GAMBAR = {
  hati: { siluet: <path d={HATI} />, isi: <><path d={HATI} fill="#e8536f" /><path d="M26 34Q30 25 38 27" {...garis} stroke="#fff" strokeWidth="5" /></> },
  bintang: { siluet: <path d={BINTANG} />, isi: <><path d={BINTANG} fill="#ffcf4d" stroke="#ffcf4d" strokeWidth="5" strokeLinejoin="round" />{wajahKecil(50)}<path d="M45 57Q50 62 55 57" {...garis} /></> },
  pita: {
    siluet: <path d="M50 46Q28 18 14 30Q8 50 18 66Q32 70 46 56L34 86L50 74L66 86L54 56Q68 70 82 66Q92 50 86 30Q72 18 50 46Z" />,
    isi: (
      <>
        <path d="M46 52L34 86L50 74L66 86L54 52Z" fill="#e77b98" />
        <path d="M50 46Q28 18 14 30Q8 50 18 66Q32 70 50 52Q68 70 82 66Q92 50 86 30Q72 18 50 46Z" fill="#f7a3b9" />
        <path d="M44 47Q30 38 22 40M44 53Q32 56 26 60M56 47Q70 38 78 40M56 53Q68 56 74 60" {...garis} stroke="#d0607f" />
        <circle cx="50" cy="50" r="8.5" fill="#e77b98" />
      </>
    ),
  },
  kilau: {
    siluet: <path d="M42 14Q46 46 76 52Q46 58 42 90Q38 58 8 52Q38 46 42 14ZM78 8Q80 24 94 27Q80 30 78 46Q76 30 62 27Q76 24 78 8Z" />,
    isi: <path d="M42 14Q46 46 76 52Q46 58 42 90Q38 58 8 52Q38 46 42 14ZM78 8Q80 24 94 27Q80 30 78 46Q76 30 62 27Q76 24 78 8Z" fill="#f6b93b" />,
  },
  kucing: {
    siluet: <path d="M20 16L38 30Q50 27 62 30L80 16L84 50Q86 84 50 84Q14 84 16 50Z" />,
    isi: (
      <>
        <path d="M20 16L38 30Q50 27 62 30L80 16L84 50Q86 84 50 84Q14 84 16 50Z" fill="#fff0dc" />
        <path d="M20 16L38 30Q24 34 17 46ZM62 30L80 16L83 46Q76 34 62 30Z" fill="#f2a65a" />
        <path d="M24 24L33 31L23 37ZM76 24L67 31L77 37Z" fill="#f7b9c0" />
        {wajahKecil()}
        <path d="M47 61H53L50 64ZM50 64Q46 70 42 66M50 64Q54 70 58 66" {...garis} fill="#e8536f" />
        <path d="M22 60L10 57M22 66L11 68M78 60L90 57M78 66L89 68" {...garis} strokeWidth="1.8" />
      </>
    ),
  },
  kelinci: {
    siluet: <path d="M34 40Q22 6 33 5Q45 6 45 36H55Q55 6 67 5Q78 6 66 40Q84 48 82 66Q78 88 50 88Q22 88 18 66Q16 48 34 40Z" />,
    isi: (
      <>
        <path d="M34 40Q22 6 33 5Q45 6 45 36H55Q55 6 67 5Q78 6 66 40Q84 48 82 66Q78 88 50 88Q22 88 18 66Q16 48 34 40Z" fill="#fffaf5" />
        <path d="M37 34Q29 12 34 11Q40 12 41 34ZM63 34Q71 12 66 11Q60 12 59 34Z" fill="#f7b9c0" />
        {wajahKecil(60)}
        <path d="M50 66V70M50 70Q45 75 41 71M50 70Q55 75 59 71" {...garis} />
        <circle cx="50" cy="66" r="2.6" fill="#e8536f" />
      </>
    ),
  },
  kodok: {
    siluet: <path d="M18 40A15 15 0 0 1 45 26H55A15 15 0 0 1 82 40Q92 52 86 66Q78 84 50 84Q22 84 14 66Q8 52 18 40Z" />,
    isi: (
      <>
        <path d="M18 40A15 15 0 0 1 45 26H55A15 15 0 0 1 82 40Q92 52 86 66Q78 84 50 84Q22 84 14 66Q8 52 18 40Z" fill="#86c66c" />
        <circle cx="32" cy="33" r="9.5" fill="#fffdf6" /><circle cx="68" cy="33" r="9.5" fill="#fffdf6" />
        <circle cx="34" cy="34" r="5.4" fill={T} /><circle cx="66" cy="34" r="5.4" fill={T} /><circle cx="32" cy="32" r="1.8" fill="#fff" /><circle cx="64" cy="32" r="1.8" fill="#fff" />
        <path d="M28 58Q50 78 72 58" {...garis} stroke="#2f5f2c" strokeWidth="3" />
        <ellipse cx="22" cy="58" rx="5" ry="3.4" fill="#f58f92" opacity=".75" /><ellipse cx="78" cy="58" rx="5" ry="3.4" fill="#f58f92" opacity=".75" />
      </>
    ),
  },
  bebek: {
    siluet: <path d="M46 14Q50 4 58 8Q84 18 80 46Q92 62 80 78Q68 90 48 90Q24 90 20 74Q14 58 22 46Q18 20 46 14Z" />,
    isi: (
      <>
        <path d="M22 60Q10 66 14 80Q26 82 32 72ZM78 60Q90 66 86 80Q74 82 68 72Z" fill="#fbc93a" />
        <ellipse cx="50" cy="70" rx="30" ry="20" fill="#ffdb5c" /><circle cx="50" cy="40" r="28" fill="#ffdb5c" />
        <path d="M50 13Q46 5 40 8M50 13Q52 4 60 6" {...garis} stroke="#d99a1c" />
        {wajahKecil(38)}
        <path d="M38 47Q50 38 62 47Q50 58 38 47Z" fill="#f28a35" /><path d="M39 47Q50 50 61 47" {...garis} stroke="#a04e12" strokeWidth="1.6" />
      </>
    ),
  },
  telapak: {
    siluet: <path d="M50 46Q74 48 78 70Q78 88 60 84Q50 80 40 84Q22 88 22 70Q26 48 50 46ZM8 46A9 12 0 1 1 28 46A9 12 0 1 1 8 46ZM27 26A9 13 0 1 1 47 26A9 13 0 1 1 27 26ZM53 26A9 13 0 1 1 73 26A9 13 0 1 1 53 26ZM72 46A9 12 0 1 1 92 46A9 12 0 1 1 72 46Z" />,
    isi: <g fill="#e98aa0"><path d="M50 46Q74 48 78 70Q78 88 60 84Q50 80 40 84Q22 88 22 70Q26 48 50 46Z" /><ellipse cx="18" cy="46" rx="9" ry="12" /><ellipse cx="37" cy="26" rx="9" ry="13" /><ellipse cx="63" cy="26" rx="9" ry="13" /><ellipse cx="82" cy="46" rx="9" ry="12" /></g>,
  },
  stroberi: {
    siluet: <path d="M50 10L58 20Q84 20 84 40Q80 70 50 90Q20 70 16 40Q16 20 42 20Z" />,
    isi: (
      <>
        <path d="M50 24Q84 14 84 40Q80 70 50 90Q20 70 16 40Q16 14 50 24Z" fill="#ec4a5e" />
        <path d="M50 10L57 20L74 16L66 28L74 36L58 33L50 42L42 33L26 36L34 28L26 16L43 20Z" fill="#6bb35a" />
        <path d="M28 46v4M50 50v4M72 46v4M38 60v4M62 60v4M50 73v4" {...garis} stroke="#ffe3a8" strokeWidth="3" />
      </>
    ),
  },
  bunga: {
    siluet: <><circle cx="50" cy="26" r="17" /><circle cx="73" cy="43" r="17" /><circle cx="64" cy="70" r="17" /><circle cx="36" cy="70" r="17" /><circle cx="27" cy="43" r="17" /></>,
    isi: <><g fill="#ffc2b0"><circle cx="50" cy="26" r="17" /><circle cx="73" cy="43" r="17" /><circle cx="64" cy="70" r="17" /><circle cx="36" cy="70" r="17" /><circle cx="27" cy="43" r="17" /></g><circle cx="50" cy="51" r="12" fill="#ffd75e" /><circle cx="46" cy="50" r="1.8" fill={T} /><circle cx="54" cy="50" r="1.8" fill={T} /><path d="M47 55Q50 58 53 55" {...garis} strokeWidth="1.6" /></>,
  },
  awan: {
    siluet: <path d="M26 74Q8 72 10 56Q12 44 26 44Q30 24 50 24Q68 24 73 42Q90 42 91 57Q90 74 74 74Z" />,
    isi: <><path d="M26 74Q8 72 10 56Q12 44 26 44Q30 24 50 24Q68 24 73 42Q90 42 91 57Q90 74 74 74Z" fill="#bfe0f7" />{wajahKecil(52)}<path d="M45 60Q50 65 55 60" {...garis} /></>,
  },
  gemes: { siluet: <path d="M12 34Q12 24 22 24H78Q88 24 88 34V62Q88 72 78 72H42L28 86L30 72H22Q12 72 12 62Z" />, isi: <><path d="M12 34Q12 24 22 24H78Q88 24 88 34V62Q88 72 78 72H42L28 86L30 72H22Q12 72 12 62Z" fill="#f7a3b9" />{tulisan('GEMES!', '#7c2d34', 17.5)}</> },
  lucu: { siluet: <path d="M50 8L60 20L76 14L78 30L94 36L86 50L94 64L78 70L76 86L60 80L50 92L40 80L24 86L22 70L6 64L14 50L6 36L22 30L24 14L40 20Z" />, isi: <><path d="M50 8L60 20L76 14L78 30L94 36L86 50L94 64L78 70L76 86L60 80L50 92L40 80L24 86L22 70L6 64L14 50L6 36L22 30L24 14L40 20Z" fill="#ffcf4d" /><g transform="rotate(-8 50 50)">{tulisan('LUCU!', '#9c2b45', 21)}</g></> },
};

export const Stiker = ({ jenis, ...sisa }) => {
  const g = GAMBAR[jenis];
  if (!g) return null;
  return (
    <svg viewBox="-6 -6 112 112" aria-hidden="true" {...sisa}>
      <g fill="#fffdf8" stroke="#fffdf8" strokeWidth="11" strokeLinejoin="round">{g.siluet}</g>
      {g.isi}
    </svg>
  );
};

const letak = (s) => ({ position: 'absolute', left: `${s.x * 100}%`, top: `${s.y * 100}%`, transform: `translate(-50%, -50%) rotate(${s.putar}deg)` });

/** Stiker yang ikut tercetak, di atas papan kartu selebar 540 px. */
export const LapisStiker = ({ stiker = [] }) => stiker.map((s) => (
  <div key={s.id} data-stiker={s.jenis} style={{ ...letak(s), width: LEBAR_STIKER * s.besar, height: LEBAR_STIKER * s.besar }}>
    <Stiker jenis={s.jenis} style={{ display: 'block', width: '100%', height: '100%' }} />
  </div>
));

/** Pegangan stiker di atas pratinjau: geser, atau pilih untuk mengubahnya. `skala` = pratinjau dibanding papan. */
export const PeganganStiker = ({ stiker, skala, pilih, onPilih, onUbah }) => {
  const geser = useRef(null);
  const kotak = useRef(null);
  return (
    <div ref={kotak} className="absolute inset-0">
      {stiker.map((s) => {
        const sisi = Math.max(34, LEBAR_STIKER * s.besar * skala);
        return (
          <button
            key={s.id}
            type="button"
            aria-label={`Stiker ${JENIS_STIKER.find((j) => j.id === s.jenis).label}`}
            aria-pressed={pilih === s.id}
            className={`cursor-grab touch-none rounded-lg outline-none active:cursor-grabbing ${pilih === s.id ? 'ring-2 ring-[color:var(--retro-burgundy)] ring-offset-1' : 'focus-visible:ring-2 focus-visible:ring-[color:var(--retro-burgundy)]'}`}
            style={{ ...letak(s), width: sisi, height: sisi }}
            onPointerDown={(e) => {
              onPilih(s.id);
              e.currentTarget.setPointerCapture?.(e.pointerId);
              geser.current = { id: s.id, px: e.clientX, py: e.clientY, x: s.x, y: s.y };
            }}
            onPointerMove={(e) => {
              const g = geser.current;
              const r = kotak.current?.getBoundingClientRect();
              if (!g || g.id !== s.id || !r?.width) return;
              onUbah(geserStiker(stiker, s.id, g.x + (e.clientX - g.px) / r.width, g.y + (e.clientY - g.py) / r.height));
            }}
            onPointerUp={() => { geser.current = null; }}
            onPointerCancel={() => { geser.current = null; }}
            onFocus={() => onPilih(s.id)}
            onKeyDown={(e) => {
              const [dx, dy] = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key] || [];
              if (dx === undefined && e.key !== 'Delete' && e.key !== 'Backspace') return;
              e.preventDefault();
              onUbah(dx === undefined ? stiker.filter((x) => x.id !== s.id) : geserStiker(stiker, s.id, s.x + dx, s.y + dy));
            }}
          />
        );
      })}
    </div>
  );
};

const alat = 'flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--retro-brown-dark)]/15 bg-white/80 text-lg text-[color:var(--retro-text-primary)] active:scale-95 disabled:opacity-35';
/** Laci stiker dan alat untuk stiker yang dipilih. */
export const LaciStiker = ({ stiker, pilih, penuh, onTambah, onUbah }) => {
  const s = stiker.find((x) => x.id === pilih);
  const ubah = (b) => onUbah(ubahStiker(stiker, pilih, b));
  return (
    <div className="w-full">
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]">Stiker</p>
      <div className="mt-1 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {JENIS_STIKER.map((j) => (
          <button key={j.id} type="button" disabled={penuh} onClick={() => onTambah(j.id)} aria-label={`Tempel stiker ${j.label}`} title={j.label} className="h-12 w-12 flex-shrink-0 rounded-xl bg-[#ecd9bd] p-0.5 transition-transform hover:-translate-y-0.5 active:scale-90 disabled:opacity-40">
            <Stiker jenis={j.id} className="h-full w-full" />
          </button>
        ))}
      </div>
      {stiker.length > 0 && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <button type="button" className={alat} disabled={!s || s.besar <= BESAR_MIN} onClick={() => ubah({ besar: s.besar / 1.2 })} aria-label="Kecilkan stiker" title="Kecilkan"><i className="ri-zoom-out-line" aria-hidden="true" /></button>
          <button type="button" className={alat} disabled={!s || s.besar >= BESAR_MAX} onClick={() => ubah({ besar: s.besar * 1.2 })} aria-label="Besarkan stiker" title="Besarkan"><i className="ri-zoom-in-line" aria-hidden="true" /></button>
          <button type="button" className={alat} disabled={!s} onClick={() => ubah({ putar: s.putar + 15 })} aria-label="Putar stiker" title="Putar"><i className="ri-refresh-line" aria-hidden="true" /></button>
          <button type="button" className={alat} disabled={!s} onClick={() => onUbah(stiker.filter((x) => x.id !== pilih))} aria-label="Hapus stiker" title="Hapus"><i className="ri-delete-bin-line" aria-hidden="true" /></button>
          <button type="button" className="ml-auto rounded-full px-2 py-1.5 text-[11px] font-bold text-[color:var(--retro-burgundy)] hover:underline" onClick={() => onUbah([])}>Hapus semua</button>
        </div>
      )}
      <p className="mt-1 text-[11px] text-[color:var(--retro-text-muted)]">{penuh ? 'Kartunya sudah penuh stiker.' : stiker.length ? 'Geser stikernya di kartu.' : 'Ketuk untuk menempel di kartu.'}</p>
    </div>
  );
};
