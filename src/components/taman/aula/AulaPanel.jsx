/**
 * Pop-up Aula (r6): menulis/membaca kertas tempel kebaikan, dan kartu
 * sertifikat donasi (data galeriKebaikan.js, lengkap dengan kredit).
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NOTE_MAX } from './aulaKebaikan';
import { tanggalIso } from './wargaAula';
import { KEBAIKAN_CATEGORIES } from '../../../data/galeriKebaikan';

function Modal({ label, onClose, children, wide }) {
  const box = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const first = box.current?.querySelector('textarea') || box.current?.querySelector('button, a');
    first?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab' && box.current) {
        const f = [...box.current.querySelectorAll('textarea, button:not([disabled]), a')];
        if (!f.length) return;
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div
        ref={box}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${wide ? 'max-w-lg' : 'max-w-sm'} max-h-[88dvh] overflow-y-auto rounded-2xl bg-[#fbf6ec] text-[#3a2a2e] shadow-2xl ring-1 ring-black/10 p-6`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-3 right-3 w-8 h-8 grid place-items-center rounded-full hover:bg-black/5"
        >
          <i className="ri-close-line text-lg" aria-hidden />
        </button>
        {children}
      </div>
    </div>
  );
}

/** Menulis kertas kosong, atau membaca (dan mengubah/menghapus) yang sudah ada. */
export function NotePanel({ cell, note, color, onSave, onRemove, onClose }) {
  const [edit, setEdit] = useState(!note);
  const [text, setText] = useState(note?.text || '');
  const submit = (e) => {
    e.preventDefault();
    if (text.trim()) onSave(cell, text);
  };
  return (
    <Modal label="Kertas tempel kebaikan" onClose={onClose}>
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#c0506e]/80">Kertas no. {cell + 1}</p>
      <h2 className="mt-1 text-xl font-semibold" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
        Kebaikan apa yang sudah kamu lakukan?
      </h2>
      {edit ? (
        <form onSubmit={submit} onKeyDown={(e) => e.stopPropagation()}>
          <p className="mt-1 text-sm opacity-70">Sekecil apa pun. Menyapa tetangga juga kebaikan.</p>
          <label htmlFor="aula-note" className="sr-only">
            Tulis kebaikanmu
          </label>
          <textarea
            id="aula-note"
            value={text}
            maxLength={NOTE_MAX}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Hari ini aku…"
            className="mt-4 w-full resize-none rounded-lg p-3 text-[15px] leading-relaxed outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-[#c0506e]/50 placeholder:text-black/30"
            style={{ background: color }}
          />
          <div className="mt-1 flex justify-between text-[11px] opacity-60">
            <span>Hanya tersimpan di perangkat ini.</span>
            <span>
              {text.length}/{NOTE_MAX}
            </span>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={note ? () => setEdit(false) : onClose} className="px-4 py-2 rounded-full text-sm hover:bg-black/5">
              Batal
            </button>
            <button
              type="submit"
              disabled={!text.trim()}
              className="px-5 py-2 rounded-full text-sm font-semibold bg-[#c0506e] text-white disabled:opacity-40 hover:bg-[#a8425e] transition"
            >
              Tempel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="mt-4 rounded-lg p-4 text-[16px] leading-relaxed shadow-inner" style={{ background: color }}>
            {note.text}
          </div>
          <p className="mt-2 text-[11px] opacity-60">Ditempel {tanggalIso(note.at)} · hanya di perangkat ini</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => onRemove(cell)} className="px-4 py-2 rounded-full text-sm text-[#a8425e] hover:bg-[#c0506e]/10">
              Lepas kertas
            </button>
            <button type="button" onClick={() => setEdit(true)} className="px-5 py-2 rounded-full text-sm font-semibold bg-[#3a2a2e] text-white hover:bg-black transition">
              Ubah
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

const rupiah = (n) => `Rp${Math.round(n).toLocaleString('id-ID')}`;

/** Kartu satu sertifikat donasi di dinding samping. */
export function CertPanel({ entry, onClose }) {
  const cat = KEBAIKAN_CATEGORIES.find((c) => c.id === entry.category);
  return (
    <Modal label={entry.title} onClose={onClose} wide>
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#8a6a3a]">
        {cat && <i className={`${cat.icon} mr-1`} aria-hidden />}
        {cat ? cat.label : 'Kebaikan'} · Harmoni Kebaikan
      </p>
      <h2 className="mt-1 pr-8 text-xl font-semibold" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
        {entry.title}
      </h2>
      {entry.proofUrl && (
        <img
          src={encodeURI(entry.proofUrl)}
          alt={`Bukti donasi: ${entry.title}`}
          loading="lazy"
          className="mt-4 w-full max-h-[42dvh] object-contain rounded-lg bg-black/5 ring-1 ring-black/10"
        />
      )}
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="opacity-60">Penerima</dt>
        <dd>{entry.recipient}</dd>
        {entry.amount ? (
          <>
            <dt className="opacity-60">Jumlah</dt>
            <dd>{rupiah(entry.amount)}</dd>
          </>
        ) : null}
        {entry.executedAt && (
          <>
            <dt className="opacity-60">Disalurkan</dt>
            <dd>{tanggalIso(entry.executedAt)}</dd>
          </>
        )}
        <dt className="opacity-60">Dari</dt>
        <dd>{entry.contributorCredit}</dd>
      </dl>
      <p className="mt-4 text-sm leading-relaxed opacity-80">{entry.description}</p>
      <Link to="/galeri-kebaikan" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[#8a5a2a] hover:underline">
        Lihat semua di Galeri Kebaikan <span aria-hidden>→</span>
      </Link>
    </Modal>
  );
}
