/** Foto dari peron (fotoRel.js) di Buku Perjalanan: tempatnya per stasiun, lembar kumpulannya, dan tampilan besar. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { shareOrDownload } from '../../../../lib/storyCard';
import { CAHAYA, JUMLAH_FOTO, fotoPada, getFoto, jumlahFoto, subscribeFoto } from './fotoRel';
import { judulFoto, kartuFoto, ketFoto, lembarFoto } from './kartuFoto';

const SERIF = { fontFamily: '"Fraunces Variable", Georgia, serif' };
const fokus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a2a20]';
const tombol = `inline-flex h-11 items-center gap-2 rounded-full bg-[#a3483a] px-5 text-sm font-semibold text-[#fff6e4] hover:bg-[#8a3a2e] disabled:opacity-60 ${fokus}`;
export const useFoto = () => useSyncExternalStore(subscribeFoto, getFoto).foto;
const JAM = { terang: '05.00 sampai 16.00', senja: '16.00 sampai 19.00', malam: '19.00 sampai 05.00' };

/** Halaman tempat: tiga cahaya, tiga foto. */
export function FotoStasiun({ id, onLihat }) {
  const foto = useFoto();
  return (
    <section className="mt-7">
      <h4 className="text-lg font-semibold" style={SERIF}>
        Foto dari peron
      </h4>
      <p className="text-sm opacity-80">Datang dengan kereta, nanti keretamu difoto. Beda jam, beda cahayanya.</p>
      <ul className="mt-3 grid grid-cols-3 gap-2.5">
        {CAHAYA.map((c) => {
          const f = fotoPada(id, c.id, foto);
          return (
            <li key={c.id} className="text-center text-xs">
              {f ? (
                <button type="button" onClick={() => onLihat({ foto: f })} aria-label={`Lihat foto ${judulFoto(f)}, ${ketFoto(f)}`} className={`block w-full bg-[#fffaf0] p-1.5 shadow-md transition-transform hover:-translate-y-0.5 ${fokus}`}>
                  <img src={f.url} alt="" className="aspect-[3/2] w-full object-cover" />
                </button>
              ) : (
                <div className="flex aspect-[3/2] items-center justify-center border border-dashed border-[#3a2a20]/45 px-1 leading-tight" style={{ boxSizing: 'content-box', padding: 5 }}>
                  {JAM[c.id]} WIB
                </div>
              )}
              <span className="mt-1 block">{c.nama}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Halaman Perjalanan: berapa yang terkumpul, dan lembarnya. */
export function LembarDiBuku({ onLihat }) {
  const n = jumlahFoto(useFoto());
  return (
    <section>
      <h4 className="text-lg font-semibold" style={SERIF}>
        Foto dari peron
      </h4>
      <p className="mt-1 text-sm">{n ? `${n} dari ${JUMLAH_FOTO} foto terkumpul.` : 'Belum ada. Naik kereta, nanti difoto waktu tiba.'}</p>
      {n > 0 && (
        <button type="button" className={`${tombol} mt-3`} onClick={() => onLihat({ lembar: true })}>
          <i className="ri-gallery-line" aria-hidden="true" />
          Lihat semua fotomu
        </button>
      )}
    </section>
  );
}

/** Gambar besar di dalam buku: disiapkan dulu, baru bisa dibagikan langsung dari ketukan. */
export function LihatFoto({ isi, onKembali }) {
  const foto = useFoto();
  const [hasil, setHasil] = useState(null);
  const [gagal, setGagal] = useState(false);
  const kembali = useRef(null);
  useEffect(() => {
    kembali.current?.focus();
  }, []);
  useEffect(() => {
    let url = null;
    let hidup = true;
    (isi.foto ? kartuFoto(isi.foto) : lembarFoto(foto))
      .then((blob) => {
        if (!hidup) return;
        url = URL.createObjectURL(blob);
        setHasil({ blob, url });
      })
      .catch(() => hidup && setGagal(true));
    return () => {
      hidup = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [isi, foto]);
  const nama = isi.foto ? `kereta-kenangan-${isi.foto.id}-${isi.foto.cahaya}.jpg` : 'kereta-kenangan-semua-foto.jpg';
  const judul = isi.foto ? judulFoto(isi.foto) : 'Foto dari peron';
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full items-center justify-between gap-3">
        <button ref={kembali} type="button" onClick={onKembali} className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 ring-[#3a2a20]/35 hover:bg-[#e6d4af] ${fokus}`}>
          <i className="ri-arrow-left-line" aria-hidden="true" />
          Kembali
        </button>
        <button type="button" disabled={!hasil} className={tombol} onClick={() => shareOrDownload(hasil.blob, nama, judul)}>
          <i className="ri-download-line" aria-hidden="true" />
          Simpan gambar
        </button>
      </div>
      {gagal ? (
        <p role="alert" className="text-sm">
          Gambarnya gagal disiapkan. Kembali, lalu coba buka lagi.
        </p>
      ) : hasil ? (
        <img src={hasil.url} alt={isi.foto ? `Kereta Kenangan di ${judul}. ${ketFoto(isi.foto)}` : 'Lembar foto dari semua stasiun'} className={`${isi.foto ? 'max-h-[460px]' : 'max-h-[900px]'} max-w-full shadow-xl`} />
      ) : (
        <p role="status" className="text-sm">
          Menyiapkan gambarnya…
        </p>
      )}
    </div>
  );
}
