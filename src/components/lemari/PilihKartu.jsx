/** Pilihan di lembar "Simpan kartu": warna kartu dan muka Eli. */
import { useState } from 'react';
import { BASE_LAYERS, CANVAS_ASPECT, fullSrc } from '../../data/lemari';
import { EKSPRESI } from '../../data/lemariWajah';
import { WARNA_KARTU, acakMuka } from '../../lib/lemariKartu';
import Wajah from './Wajah';

/** Potongan wajah dari base_body: 190 piksel kanvas mulai (488, 146). */
export const MukaKecil = ({ ekspresi, className = '', style }) => (
  <span className={`relative block aspect-square overflow-hidden ${className}`} style={style}>
    <span className="absolute" style={{ width: `${(1240 / 190) * 100}%`, aspectRatio: CANVAS_ASPECT, left: `${(-488 / 190) * 100}%`, top: `${(-146 / 190) * 100}%` }}>
      <img src={fullSrc(BASE_LAYERS.body)} alt="" className="absolute inset-0 h-full w-full max-w-none" />
      <Wajah ekspresi={ekspresi} diam />
    </span>
  </span>
);

const JUDUL = 'text-[10px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]';

export const PilihWarna = ({ warna, onPilih }) => (
  <div role="radiogroup" aria-label="Warna kartu" className="mt-3 flex flex-wrap items-center gap-1.5">
    <span className={`${JUDUL} mr-1`}>Warna</span>
    {WARNA_KARTU.map((w) => (
      <button
        key={w.id}
        type="button"
        role="radio"
        aria-checked={warna === w.id}
        aria-label={w.label}
        title={w.label}
        onClick={() => onPilih(w.id)}
        className={`h-9 w-9 rounded-full border-2 border-white shadow-sm transition-transform active:scale-90 ${warna === w.id ? 'ring-2 ring-[color:var(--retro-burgundy)]' : ''}`}
        style={{ background: w.latar }}
      />
    ))}
  </div>
);

/**
 * Pilih muka Eli. Di Photobooth (`muka` = daftar muka di kotaknya) pilih
 * kotaknya dulu; di bentuk lain muka yang dipilih langsung dipakai Eli.
 */
export const LaciMuka = ({ muka, ekspresi, onMuka, onEkspresi }) => {
  const [pilihan, setKotak] = useState(0);
  const kotak = muka ? Math.min(pilihan, muka.length - 1) : 0;
  const kini = muka ? muka[kotak] : ekspresi;
  const pilih = (id) => {
    if (!muka) onEkspresi(id);
    else {
      onMuka(muka.map((m, i) => (i === kotak ? id : m)));
      setKotak((kotak + 1) % muka.length);
    }
  };
  return (
    <div>
      {muka && (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-[color:var(--retro-text-muted)]">Pilih kotaknya, lalu mukanya.</p>
            <button type="button" onClick={() => onMuka(acakMuka(muka.length))} className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-[color:var(--retro-burgundy)] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95">
              <i className="ri-shuffle-line" aria-hidden="true" /> Acak muka
            </button>
          </div>
          <div role="radiogroup" aria-label="Kotak photobooth" className="mt-2 grid max-w-[24rem] grid-cols-9 gap-1.5">
            {muka.map((m, i) => (
              <button key={i} type="button" role="radio" aria-checked={i === kotak} aria-label={`Kotak ${i + 1}: ${EKSPRESI.find((e) => e.id === m)?.label}`} onClick={() => setKotak(i)} className={`relative overflow-hidden rounded-lg ${i === kotak ? 'ring-2 ring-[color:var(--retro-burgundy)] ring-offset-1' : 'opacity-75'}`}>
                <MukaKecil ekspresi={m} className="bg-[#f6e7d2]" />
                <span className="absolute bottom-0 right-0 rounded-tl-md bg-[#7c2d34] px-1 text-[9px] font-bold leading-3 text-white">{i + 1}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div role="radiogroup" aria-label="Muka Eli" className="mt-2 grid max-h-[13.5rem] grid-cols-5 gap-1.5 overflow-y-auto p-0.5 [scrollbar-width:thin]">
        {EKSPRESI.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={kini === e.id} onClick={() => pilih(e.id)} className="min-w-0 text-center transition-transform active:scale-95">
            <MukaKecil ekspresi={e.id} className={`rounded-xl bg-gradient-to-b from-[#f6e7d2] to-[#e2c9a8] ${kini === e.id ? 'ring-2 ring-[color:var(--retro-burgundy)]' : ''}`} />
            <span className="mt-0.5 block truncate text-[10px] font-bold text-[color:var(--retro-text-primary)]">{e.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
