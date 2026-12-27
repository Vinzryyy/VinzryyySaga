/**
 * Tampilan cerita Tas Pos di atas kota dan di dalam rumah: percakapan dengan
 * jawaban pemain, surat yang dibuka baris demi baris, dan isi tas.
 * Spasi / Enter / E / ketuk = lanjut, Esc = tutup (diulang lain kali).
 */
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { playSfx } from '../../../lib/townSfx';
import { ADEGAN, SURAT, TULIS } from './naskah';
import AkhirCerita, { GeserDuduk, TiraiPenutup } from './AkhirCerita';
import AdukSelai from './AdukSelai';
import DengarLonceng from './DengarLonceng';
import RangkaiLentera from './RangkaiLentera';
import SambungAmplop from './SambungAmplop';
import { akhiriSinema, sorotkan } from './sinema';
import TulisSurat from './TulisSurat';
import { getAdegan, getTas, subscribeTas, suratBerikut, tutupAdegan, ulangTas } from './tasPos';

const SERIF = { fontFamily: '"Fraunces Variable", Georgia, serif' };
const FOKUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f]';
const KERTAS = { backgroundColor: '#fff8e8', backgroundImage: 'repeating-linear-gradient(transparent 0 35px, rgba(160,110,70,.16) 35px 36px)' };
// Surat yang ditulis banyak orang: tinta, miring, dan jarak hurufnya berbeda-beda.
const TANGAN = [
  { color: '#4a3022' },
  { color: '#2f5a78', fontStyle: 'italic' },
  { color: '#7a3f2a', letterSpacing: '0.03em', fontWeight: 600 },
  { color: '#3f6a48', fontStyle: 'italic', rotate: '-1.2deg', letterSpacing: '-0.01em' },
  { color: '#6a4a86', fontWeight: 300, letterSpacing: '0.02em' },
  { color: '#4a3022', fontWeight: 600, textAlign: 'right' },
];
const GAYA = `
@keyframes tpNaik{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes tpBaris{from{opacity:0}to{opacity:1}}
.tp-naik{animation:tpNaik .28s ease-out both}.tp-baris{animation:tpBaris .7s ease-out both}
@media (prefers-reduced-motion:reduce){.tp-naik,.tp-baris{animation:none}}`;

function Percakapan({ id, onTuntas }) {
  const [langkah, setLangkah] = useState(() => ADEGAN[id]);
  const [i, setI] = useState(0);
  const [baris, setBaris] = useState(1);
  const [tersambung, setTersambung] = useState(false);
  const utama = useRef(null);
  const kini = langkah[i];
  const surat = kini.surat ? SURAT.find((s) => s.id === kini.surat) : null;
  // Pertanyaan terakhir tetap terbaca selama pemain memilih jawaban.
  const kalimat = Array.isArray(kini) ? kini : kini.pilih ? langkah[i - 1] : null;

  const maju = () => {
    if (kini.pilih || kini.aduk || kini.lonceng || kini.rangkai || kini.tulis || kini.tirai || kini.geser || kini.akhir || (kini.sambung && !tersambung)) return;
    if (surat && baris < surat.baris.length) {
      setBaris(baris + 1);
      return;
    }
    if (i + 1 < langkah.length) {
      if (langkah[i + 1].surat) playSfx('pageTurn');
      // Unsur ketiga sebuah kalimat: bunyi yang menyertainya.
      if (langkah[i + 1][2]) playSfx(langkah[i + 1][2]);
      setBaris(1);
      setI(i + 1);
      return;
    }
    const tuntas = tutupAdegan(true);
    if (tuntas) onTuntas?.(tuntas);
  };
  const pilih = (lanjut, k) => {
    playSfx('tap');
    if (!lanjut.length) {
      const tuntas = tutupAdegan(true, k);
      if (tuntas) onTuntas?.(tuntas);
      return;
    }
    setLangkah([...langkah.slice(0, i), ...lanjut]);
  };

  // Adegan penutup: kamera mengikuti yang sedang berbicara.
  const pembicara = kalimat?.[0] ?? null;
  useEffect(() => {
    if (id === 'penutup') sorotkan(pembicara);
  }, [id, pembicara]);
  useEffect(() => (id === 'penutup' ? akhiriSinema : undefined), [id]);
  const panggung = kini.tirai || kini.geser || kini.akhir;

  const aksi = useRef(null);
  useEffect(() => {
    aksi.current = maju;
  });
  useEffect(() => {
    utama.current?.focus({ preventScroll: true });
  }, [i, langkah]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Potongan amplop mengurus tombolnya sendiri (SambungAmplop.jsx).
      if (e.key !== 'Escape' && e.target.closest?.('[data-geser]')) return;
      if (e.key === 'Escape') tutupAdegan(false);
      else if (e.code === 'KeyE' || e.code === 'Space' || e.key === 'Enter') {
        // Tombol jawaban yang sedang difokus ditekan oleh browser sendiri.
        if (e.code !== 'KeyE' && e.target.closest?.('[data-jawab]')) {
          e.stopImmediatePropagation();
          return;
        }
        if (!e.repeat) aksi.current();
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div className="absolute inset-0 z-[60] flex flex-col items-center justify-end" role="dialog" aria-modal="true" aria-label={surat ? 'Surat' : kini.sambung ? 'Menyambung amplop' : kini.aduk ? 'Mengaduk selai' : kini.lonceng ? 'Lonceng angin' : kini.rangkai ? 'Memasang kertas lentera' : kini.tulis ? 'Menulis surat' : panggung ? 'Meja panjang di halaman kampung' : kalimat?.[0]} onClick={kini.sambung || kini.aduk || kini.lonceng || kini.rangkai || kini.tulis || panggung ? undefined : maju}>
      {kini.tirai && <TiraiPenutup onSelesai={() => setI(i + 1)} />}
      {kini.geser && <GeserDuduk onSelesai={() => setI(i + 1)} />}
      {kini.akhir && <AkhirCerita onSelesai={() => { const tuntas = tutupAdegan(true); if (tuntas) onTuntas?.(tuntas); }} />}
      {kini.tulis && <TulisSurat onNanti={() => tutupAdegan(false)} onSelesai={(teks) => { if (!teks) { setLangkah([...langkah, TULIS.kosong]); setI(i + 1); return; } const tuntas = tutupAdegan(true); if (tuntas) onTuntas?.(tuntas); }} />}
      {kini.rangkai && <RangkaiLentera onSelesai={(k) => { const tuntas = tutupAdegan(true, k); if (tuntas) onTuntas?.(tuntas); }} />}
      {kini.lonceng && <DengarLonceng onSelesai={() => { const tuntas = tutupAdegan(true); if (tuntas) onTuntas?.(tuntas); }} />}
      {kini.aduk && <AdukSelai onSelesai={() => { setI(i + 1); }} />}
      {kini.sambung && <SambungAmplop teks={SURAT.find((s) => s.id === id).amplop} tersambung={tersambung} onSambung={() => { playSfx('chime'); setTersambung(true); }} onBuka={maju} />}
      {surat && (
        <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-[#2a1c14]/45 p-4">
          <div className="tp-naik w-full max-w-[460px] rounded-md px-6 pb-6 pt-5 text-[#4a3022] shadow-2xl md:px-9 md:pb-8 md:pt-7" style={{ ...KERTAS, rotate: '-0.6deg' }}>
            <p className="text-[13px] italic text-[#8a5a3a]">{surat.amplop}</p>
            <div aria-live="polite" className="mt-3 min-h-[150px] space-y-2.5 text-[17px] leading-[1.5] md:min-h-[230px] md:text-[19px]" style={SERIF}>
              {surat.baris.slice(0, baris).map((b, k) => (
                <p key={b} className="tp-baris" style={surat.tangan ? TANGAN[k % TANGAN.length] : undefined}>{b}</p>
              ))}
            </div>
            <div className="mt-3 text-right">
              <button ref={utama} type="button" onClick={(e) => { e.stopPropagation(); maju(); }} className={`min-h-[44px] rounded-full bg-[#b5562f] px-5 text-sm font-medium text-white hover:bg-[#9c4624] ${FOKUS} focus-visible:ring-offset-2`}>
                {baris < surat.baris.length ? 'Baca lagi' : 'Lipat suratnya'}
              </button>
            </div>
          </div>
        </div>
      )}
      {kalimat && (
        <div className="w-full max-w-[680px] px-3 pb-3 md:pb-9 [@media(max-height:500px)]:max-w-[calc(100vw-18.5rem)] [@media(max-height:500px)]:px-0" style={{ paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))' }}>
          <div key={langkah.indexOf(kalimat)} className="tp-naik rounded-2xl bg-[#fff8ea] px-5 py-4 text-[#4a3022] shadow-2xl ring-1 ring-[#b5562f]/20 md:px-7 md:py-5">
            <p className="text-[13px] font-semibold text-[#b5562f]">{kalimat[0]}</p>
            <p aria-live="polite" className="mt-1 text-[17px] leading-snug md:text-xl" style={SERIF}>{kalimat[1]}</p>
            {kini.pilih ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {kini.pilih.map(([teks, lanjut], k) => (
                  <button key={teks} ref={k === 0 ? utama : null} type="button" data-jawab onClick={(e) => { e.stopPropagation(); pilih(lanjut, k); }} className={`min-h-[44px] rounded-full border border-[#b5562f]/45 bg-white px-4 text-left text-[15px] hover:bg-[#ffe9d2] ${FOKUS}`}>
                    {teks}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-1 text-right">
                <button ref={utama} type="button" onClick={(e) => { e.stopPropagation(); maju(); }} className={`-mb-2 -mr-2 min-h-[44px] rounded-full px-4 text-sm font-medium text-[#b5562f] hover:bg-[#ffe9d2] ${FOKUS}`}>
                  {i + 1 < langkah.length ? 'Lanjut' : 'Selesai'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Percakapan atau surat yang sedang berlangsung. onTuntas(id) sesudah dibaca sampai akhir. */
export function AdeganCerita({ onTuntas }) {
  const adegan = useSyncExternalStore(subscribeTas, getAdegan);
  if (!adegan) return null;
  return (
    <>
      <style>{GAYA}</style>
      <Percakapan key={adegan.no} id={adegan.id} onTuntas={onTuntas} />
    </>
  );
}

const PROSES = {
  bangku: { k: 'kacamata', dicari: 'Mencari kacamata di rumahnya', dibawa: 'Kacamatanya sudah ketemu' },
  sebelah: { k: 'lem', dicari: 'Mencari lem di laci mereka', dibawa: 'Lemnya sudah ketemu' },
  selai: { k: 'selai', dicari: 'Memetik aprikot di taman timur', dibawa: 'Aprikotnya siap dimasak' },
  sumur: { k: 'lonceng', dicari: 'Mendengarkan pantai timur laut', dibawa: 'Ada cerita untuk penimba sumur' },
  lentera: { k: 'lentera', dibawa: 'Pintunya sudah terbuka' },
};
const tanyaUlang = () => (getTas().tulisan ? 'Semua surat kembali ke tas, dan tulisanmu di amplop ketujuh ikut terhapus. Ulang dari awal?' : 'Semua surat kembali ke tas. Ulang dari awal?');
/** Isi tas: tujuh surat, dan mengulang cerita dari awal. */
export function IsiTas({ onClose }) {
  const tas = useSyncExternalStore(subscribeTas, getTas);
  const giliranKosong = suratBerikut()?.id === 'kosong';
  const [yakin, setYakin] = useState(false);
  const kotak = useRef(null);
  useEffect(() => {
    kotak.current?.querySelector('button')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape' || e.code === 'KeyT') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === 'Tab') {
        const b = [...kotak.current.querySelectorAll('button')];
        const n = b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
        e.preventDefault();
        b[(n + b.length) % b.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#2a1c14]/45 p-3" role="dialog" aria-modal="true" aria-labelledby="tas-judul" onClick={onClose}>
      <style>{GAYA}</style>
      <div ref={kotak} className="tp-naik max-h-[92%] w-full max-w-xl overflow-y-auto rounded-2xl bg-[#fff8ea] p-5 text-[#4a3022] shadow-2xl md:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-4">
          <h2 id="tas-judul" className="text-2xl" style={SERIF}>Tas pos</h2>
          <button type="button" aria-label="Tutup tas" onClick={onClose} className={`grid h-11 w-11 place-items-center rounded-full hover:bg-[#ffe9d2] ${FOKUS}`}>
            <i className="ri-close-line text-xl" />
          </button>
        </div>
        <ul className="mt-2 divide-y divide-[#b5562f]/15">
          {SURAT.map((s) => {
            const sampai = tas.sampai.includes(s.id);
            return (
              <li key={s.id} className="flex items-start gap-3 py-2.5">
                <i aria-hidden="true" className={`${sampai ? 'ri-check-line text-[#5f7f4a]' : 'ri-mail-line text-[#b5562f]'} mt-0.5 text-xl`} />
                <div>
                  <p className={`text-[16px] leading-snug ${s.amplop ? '' : 'italic opacity-75'}`} style={SERIF}>{s.amplop || 'Amplop ini tidak ada tulisannya.'}</p>
                  <p className="mt-0.5 text-[13px] text-[#7a5540]">
                    {s.id === 'kosong' && (sampai || giliranKosong) ? (sampai ? (tas.tulisan ? `Sudah disegel. Isinya: “${tas.tulisan}”` : 'Sudah disegel, tetap kosong.') : 'Tanyakan ke pembuat lentera') : sampai ? `Sudah sampai: ${s.keNama}` : (PROSES[s.id]?.[tas[PROSES[s.id].k]] ?? 'Masih menunggu')}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 border-t border-[#b5562f]/15 pt-3">
          {yakin ? (
            <>
              <p className="text-[15px]">{tanyaUlang()}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setYakin(false)} className={`min-h-[44px] rounded-full border border-[#b5562f]/45 bg-white px-4 text-sm hover:bg-[#ffe9d2] ${FOKUS}`}>Tidak jadi</button>
                <button type="button" onClick={() => { ulangTas(); onClose(); }} className={`min-h-[44px] rounded-full bg-[#b5562f] px-4 text-sm font-medium text-white hover:bg-[#9c4624] ${FOKUS}`}>Ya, ulang</button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#7a5540]">
              {tas.sampai.length === SURAT.length && !tas.tamat && <span className="w-full text-[15px] text-[#4a3022]">Tasnya sudah ringan. Ada meja panjang di halaman kampung.</span>}
              <span>Tersimpan otomatis di perangkat ini. Semua tokohnya rekaan.</span>
              <button type="button" onClick={() => setYakin(true)} className={`min-h-[44px] rounded-full px-3 underline underline-offset-4 hover:bg-[#ffe9d2] ${FOKUS}`}>Ulang dari awal</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Tawaran saat kembali ke kota dengan cerita yang belum selesai. */
export function LanjutkanCerita({ onClose }) {
  const [yakin, setYakin] = useState(false);
  const kotak = useRef(null);
  useEffect(() => {
    kotak.current?.querySelector('[data-utama]')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, yakin]);
  const kedua = `min-h-[44px] rounded-full border border-[#b5562f]/45 bg-white px-4 text-[15px] hover:bg-[#ffe9d2] ${FOKUS}`;
  const utama = `min-h-[44px] rounded-full bg-[#b5562f] px-5 text-[15px] font-medium text-white hover:bg-[#9c4624] ${FOKUS} focus-visible:ring-offset-2`;
  return (
    <div className="absolute inset-x-0 bottom-0 z-[60] flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" role="dialog" aria-labelledby="lanjut-judul">
      <style>{GAYA}</style>
      <div ref={kotak} className="tp-naik w-full max-w-xl rounded-2xl bg-[#fff8ea] p-5 text-[#4a3022] shadow-2xl md:mb-6">
        <p id="lanjut-judul" className="text-xl leading-snug" style={SERIF}>{yakin ? tanyaUlang() : 'Tas posmu masih di bahu. Lanjutkan?'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {yakin ? (
            <>
              <button type="button" data-utama onClick={() => setYakin(false)} className={kedua}>Tidak jadi</button>
              <button type="button" onClick={() => { ulangTas(); onClose(); }} className={utama}>Ya, ulang</button>
            </>
          ) : (
            <>
              <button type="button" data-utama onClick={onClose} className={utama}>Lanjutkan</button>
              <button type="button" onClick={() => setYakin(true)} className={kedua}>Ulang dari awal</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
