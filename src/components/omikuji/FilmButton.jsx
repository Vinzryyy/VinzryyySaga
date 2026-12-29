/**
 * "Buat video": the slip as a short film (lib/omikujiFilm.js), made on this
 * device. It is only offered where the browser can write one. When it is
 * ready it plays in a dialog, and a second tap shares or saves it (browsers
 * refuse navigator.share without a fresh tap).
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { filmFormat } from '../../lib/filmFormat';
import { shareOrDownload } from '../../lib/storyCard';
import { isCalm } from './OmikujiStage';

const FilmButton = ({ film, filename, title, onShare }) => {
  const [state, setState] = useState('idle'); // idle, making, failed
  const [percent, setPercent] = useState(0);
  const [made, setMade] = useState(null); // { blob, url }
  const [open, setOpen] = useState(false);
  const stop = useRef(null);
  const button = useRef(null);
  const [format, setFormat] = useState(null);
  useEffect(() => {
    let here = true;
    filmFormat().then((f) => here && setFormat(f));
    return () => {
      here = false;
      stop.current?.abort();
    };
  }, []);
  useEffect(() => (made ? () => URL.revokeObjectURL(made.url) : undefined), [made]);
  if (!format) return null;

  const make = async () => {
    if (made) {
      setOpen(true);
      return;
    }
    if (state === 'making') {
      stop.current?.abort();
      return;
    }
    const gone = new AbortController();
    stop.current = gone;
    setPercent(0);
    setState('making');
    try {
      const [{ makeFilm }, look] = await Promise.all([
        import('../../lib/omikujiFilm'),
        import('./eliLook.js').then((m) => m.drawSavedLook()).catch(() => null), // in the clothes from the visitor's Lemari
      ]);
      const blob = await makeFilm({ ...film(), format, look, signal: gone.signal, onProgress: (p) => !gone.signal.aborted && setPercent(Math.round(p * 100)) });
      if (gone.signal.aborted || !blob) {
        setState('idle');
        return;
      }
      setMade({ blob, url: URL.createObjectURL(blob) });
      setState('idle');
      setOpen(true);
    } catch {
      setState(gone.signal.aborted ? 'idle' : 'failed');
    }
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={make}
        className="omk-film-go inline-flex min-h-[44px] items-center px-5 py-2 rounded-full text-sm font-bold border border-[color:var(--retro-cream)]/40 text-[color:var(--retro-cream)] hover:border-[color:var(--retro-cream)]"
      >
        <i className={`${state === 'making' ? 'ri-close-line' : 'ri-movie-2-line'} mr-1.5`} aria-hidden="true" />
        {state === 'making' ? `Batalkan, ${percent}%` : state === 'failed' ? 'Videonya gagal, coba lagi' : made ? 'Lihat video' : 'Buat video'}
      </button>
      {open && made && <Film made={made} filename={filename} title={title} onShare={onShare} onClose={close} />}
    </>
  );
};

const Film = ({ made, filename, title, onShare, onClose }) => {
  const [saved, setSaved] = useState(false);
  const share = useRef(null);
  useEffect(() => {
    share.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="omk-film" role="dialog" aria-modal="true" aria-label={`Video ${title}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div>
        <video src={made.url} controls loop playsInline autoPlay={!isCalm()} muted />
        <p>{saved ? 'Videonya sudah diunduh. Kalau tidak ada di galeri, cari di folder unduhan.' : 'Dibuat di perangkatmu, tidak dikirim ke mana-mana.'}</p>
        <div>
          <button
            ref={share}
            type="button"
            className="omk-pill"
            onClick={() => {
              onShare?.();
              if (shareOrDownload(made.blob, filename, title) === 'downloaded') setSaved(true);
            }}
          >
            Bagikan video
          </button>
          <button type="button" className="omk-pill is-second" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default FilmButton;
